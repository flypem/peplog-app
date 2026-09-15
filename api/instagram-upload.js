import { supabaseAdmin } from "./_ig_lib.js";

export const config = { api: { bodyParser: { sizeLimit: "10mb" } } };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const secret = req.headers["x-publish-secret"];
  if (!process.env.INSTAGRAM_PUBLISH_SECRET || secret !== process.env.INSTAGRAM_PUBLISH_SECRET) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const { imageBase64, filename, contentType, mediaKind } = req.body || {};

  // Video path: a Reel is tens of megabytes, far past the 10mb body limit
  // above, so the file must never travel through this function. Instead we
  // hand back a signed URL and the browser uploads straight to storage.
  if (mediaKind === "video") {
    try {
      const safeName = (filename || "reel.mp4").replace(/[^a-zA-Z0-9._-]/g, "");
      const path = `videos/${Date.now()}-${safeName}`;

      const { data, error } = await supabaseAdmin.storage
        .from("social-posts")
        .createSignedUploadUrl(path);

      if (error) return res.status(400).json({ error: error.message });

      const { data: pub } = supabaseAdmin.storage.from("social-posts").getPublicUrl(path);

      return res.status(200).json({
        uploadUrl: data.signedUrl,
        token: data.token,
        path,
        // Only usable once the browser has PUT the file to uploadUrl.
        url: pub.publicUrl,
        contentType: contentType || "video/mp4",
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  if (!imageBase64) return res.status(400).json({ error: "imageBase64 is required" });

  try {
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64Data, "base64");
    const path = `${Date.now()}-${(filename || "post.png").replace(/[^a-zA-Z0-9._-]/g, "")}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from("social-posts")
      .upload(path, buffer, { contentType: "image/png", upsert: false });

    if (uploadError) return res.status(400).json({ error: uploadError.message });

    const { data } = supabaseAdmin.storage.from("social-posts").getPublicUrl(path);
    res.status(200).json({ url: data.publicUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
