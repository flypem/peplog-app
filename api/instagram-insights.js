import { supabaseAdmin, getInstagramCredentials } from "./_ig_lib.js";

const GRAPH = "https://graph.facebook.com/v21.0";

// Records where the account stands right now, so growth can be read as a trend
// instead of a number someone happens to glance at. Every call appends a row to
// instagram_metrics_log — the history is the point, not the single reading.
//
// Hit it in a browser: /api/instagram-insights?secret=YOUR_ADMIN_SECRET
export default async function handler(req, res) {
  const { secret } = req.query;
  if (!process.env.INSTAGRAM_ADMIN_SECRET || secret !== process.env.INSTAGRAM_ADMIN_SECRET) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const creds = await getInstagramCredentials();
  if (!creds || !creds.access_token) {
    return res.status(400).json({ error: "Instagram isn't connected yet." });
  }

  try {
    const url = `${GRAPH}/${creds.ig_user_id}?fields=followers_count,media_count&access_token=${encodeURIComponent(creds.access_token)}`;
    const graphRes = await fetch(url);
    const data = await graphRes.json();
    if (!graphRes.ok) throw new Error(`Insights fetch failed: ${JSON.stringify(data)}`);

    await supabaseAdmin.from("instagram_metrics_log").insert({
      followers_count: data.followers_count ?? null,
      media_count: data.media_count ?? null,
    });

    // Include the previous reading so the response answers "are we growing?"
    // rather than just "what's the number today?".
    const { data: history } = await supabaseAdmin
      .from("instagram_metrics_log")
      .select("captured_at, followers_count, media_count")
      .order("captured_at", { ascending: false })
      .limit(2);

    const previous = history && history.length > 1 ? history[1] : null;

    return res.status(200).json({
      followers: data.followers_count ?? null,
      posts: data.media_count ?? null,
      since_last_check: previous
        ? {
            checked_at: previous.captured_at,
            followers_change: (data.followers_count ?? 0) - (previous.followers_count ?? 0),
            posts_change: (data.media_count ?? 0) - (previous.media_count ?? 0),
          }
        : "First reading — nothing to compare against yet.",
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
