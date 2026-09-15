import { supabaseAdmin } from "./_ig_lib.js";
import { resolveMediaType } from "./_ig_publish.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const secret = req.headers["x-publish-secret"];
  if (!process.env.INSTAGRAM_PUBLISH_SECRET || secret !== process.env.INSTAGRAM_PUBLISH_SECRET) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const { posts } = req.body || {};
  if (!Array.isArray(posts) || posts.length === 0) {
    return res.status(400).json({
      error: "posts must be a non-empty array of {imageUrl or imageUrls, caption, scheduledFor}",
    });
  }

  const rows = posts.map((p) => {
    const urls =
      Array.isArray(p.imageUrls) && p.imageUrls.length > 0 ? p.imageUrls : p.imageUrl ? [p.imageUrl] : null;

    // altText for a single image, altTexts for one-per-carousel-slide. Written
    // by the weekly content task so nothing goes out without a description.
    const altTexts = Array.isArray(p.altTexts) && p.altTexts.length > 0 ? p.altTexts : null;

    return {
      image_urls: urls,
      video_url: p.videoUrl || null,
      media_type: resolveMediaType({ mediaType: p.mediaType, videoUrl: p.videoUrl, imageUrls: urls || [] }),
      alt_text: p.altText || null,
      alt_texts: altTexts,
      caption: p.caption || "",
      scheduled_for: p.scheduledFor,
      status: "draft",
    };
  });

  const { data, error } = await supabaseAdmin.from("scheduled_posts").insert(rows).select();
  if (error) return res.status(400).json({ error: error.message });

  res.status(200).json({ success: true, count: data.length });
}
