import { supabaseAdmin, getInstagramCredentials } from "./_ig_lib.js";
import {
  publishToInstagram,
  createVideoContainer,
  getContainerStatus,
  publishContainer,
  resolveMediaType,
} from "./_ig_publish.js";

// Vercel kills a Hobby function at 60 seconds. Video needs that headroom.
export const config = { maxDuration: 60 };

// How long to sit and wait for Instagram to finish transcoding a video before
// giving up and handing the job to the next run. Kept well under the 60s
// ceiling so there's always time left to actually publish and write the row.
const VIDEO_WAIT_MS = 40000;
const VIDEO_POLL_MS = 5000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Processes at most ONE due post per run, not everything due at once — this
// runs every 30 minutes, so if several posts are due around the same time
// they publish spaced out across successive runs instead of all landing in
// the same burst. Deliberate pacing, not a limitation to "fix" later.
export default async function handler(req, res) {
  const { secret } = req.query;
  if (!process.env.INSTAGRAM_ADMIN_SECRET || secret !== process.env.INSTAGRAM_ADMIN_SECRET) {
    return res.status(403).send("Forbidden");
  }

  const creds = await getInstagramCredentials();
  if (!creds || !creds.access_token) {
    return res.status(400).json({ error: "Instagram isn't connected yet." });
  }

  const igUserId = creds.ig_user_id;
  const accessToken = creds.access_token;

  // ---- Phase 2 first: finish any video left transcoding by an earlier run.
  // Doing this before picking up new work means a parked Reel always gets
  // published on the very next run rather than queueing behind fresh posts.
  const { data: parked } = await supabaseAdmin
    .from("scheduled_posts")
    .select("*")
    .eq("status", "processing")
    .not("container_id", "is", null)
    .order("scheduled_for", { ascending: true })
    .limit(1);

  if (parked && parked.length > 0) {
    const post = parked[0];
    try {
      const status = await getContainerStatus(accessToken, post.container_id);
      if (status === "FINISHED") {
        const postId = await publishContainer(igUserId, accessToken, post.container_id);
        await supabaseAdmin
          .from("scheduled_posts")
          .update({ status: "posted", post_id: postId, error: null })
          .eq("id", post.id);
        return res.status(200).json({ processed: 1, result: { id: post.id, status: "posted", postId, phase: "resumed" } });
      }
      // Still encoding — leave it exactly as it is and try again next run.
      return res.status(200).json({ processed: 0, message: `Video still processing (${status}).`, id: post.id });
    } catch (err) {
      await supabaseAdmin
        .from("scheduled_posts")
        .update({ status: "failed", error: err.message })
        .eq("id", post.id);
      return res.status(200).json({ processed: 1, result: { id: post.id, status: "failed", error: err.message } });
    }
  }

  // ---- Phase 1: pick up the oldest post that's due.
  const { data: due, error: fetchError } = await supabaseAdmin
    .from("scheduled_posts")
    .select("*")
    .eq("status", "pending")
    .lte("scheduled_for", new Date().toISOString())
    .order("scheduled_for", { ascending: true })
    .limit(1);

  if (fetchError) return res.status(500).json({ error: fetchError.message });
  if (!due || due.length === 0) {
    return res.status(200).json({ processed: 0, message: "Nothing due right now." });
  }

  const post = due[0];
  const urls = post.image_urls && post.image_urls.length > 0 ? post.image_urls : post.image_url ? [post.image_url] : [];
  const kind = resolveMediaType({
    mediaType: post.media_type,
    videoUrl: post.video_url,
    imageUrls: urls,
  });

  try {
    // Images and carousels publish in one shot, same as they always have.
    if (kind === "IMAGE" || kind === "CAROUSEL") {
      const postId = await publishToInstagram({
        igUserId,
        accessToken,
        imageUrls: urls,
        caption: post.caption,
        altText: post.alt_text,
        altTexts: post.alt_texts,
      });
      await supabaseAdmin
        .from("scheduled_posts")
        .update({ status: "posted", post_id: postId, error: null })
        .eq("id", post.id);
      return res.status(200).json({
        processed: 1,
        result: { id: post.id, status: "posted", postId, kind, images: urls.length },
      });
    }

    // Reels and Stories: create the container, then wait for Instagram to
    // finish encoding. If it's taking too long, park the container id and let
    // the next run publish it — never create a second container for the same
    // post, which is how you end up double-posting.
    const containerId = await createVideoContainer({
      igUserId,
      accessToken,
      videoUrl: post.video_url,
      imageUrl: urls[0],
      mediaType: kind,
      caption: post.caption,
    });

    await supabaseAdmin.from("scheduled_posts").update({ container_id: containerId }).eq("id", post.id);

    const deadline = Date.now() + VIDEO_WAIT_MS;
    let status = await getContainerStatus(accessToken, containerId);
    while (status !== "FINISHED" && Date.now() < deadline) {
      await sleep(VIDEO_POLL_MS);
      status = await getContainerStatus(accessToken, containerId);
    }

    if (status !== "FINISHED") {
      await supabaseAdmin.from("scheduled_posts").update({ status: "processing" }).eq("id", post.id);
      return res.status(200).json({
        processed: 0,
        message: "Video still encoding — parked, the next run will publish it.",
        result: { id: post.id, status: "processing", kind, containerId },
      });
    }

    const postId = await publishContainer(igUserId, accessToken, containerId);
    await supabaseAdmin
      .from("scheduled_posts")
      .update({ status: "posted", post_id: postId, error: null })
      .eq("id", post.id);
    return res.status(200).json({ processed: 1, result: { id: post.id, status: "posted", postId, kind } });
  } catch (err) {
    await supabaseAdmin
      .from("scheduled_posts")
      .update({ status: "failed", error: err.message })
      .eq("id", post.id);
    return res.status(200).json({ processed: 1, result: { id: post.id, status: "failed", error: err.message } });
  }
}
