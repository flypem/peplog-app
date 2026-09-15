const GRAPH = "https://graph.facebook.com/v21.0";

async function createContainer(igUserId, accessToken, params) {
  const res = await fetch(`${GRAPH}/${igUserId}/media`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...params, access_token: accessToken }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Container creation failed: ${JSON.stringify(data)}`);
  return data.id;
}

export async function publishContainer(igUserId, accessToken, creationId) {
  const res = await fetch(`${GRAPH}/${igUserId}/media_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ creation_id: creationId, access_token: accessToken }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Publish failed: ${JSON.stringify(data)}`);
  return data.id;
}

// Works out what kind of post this is from the data itself, so rows created
// before media_type existed (and rows that just take the 'IMAGE' column
// default) still publish correctly — a row with 4 image_urls is a carousel
// regardless of what media_type says.
export function resolveMediaType({ mediaType, videoUrl, imageUrls }) {
  const urls = Array.isArray(imageUrls) ? imageUrls.filter(Boolean) : [];
  if (mediaType === "STORIES") return "STORIES";
  if (videoUrl) return "REELS";
  if (urls.length > 1) return "CAROUSEL";
  return "IMAGE";
}

// A video container isn't publishable the moment it's created — Instagram has
// to transcode the file first, which takes anywhere from a few seconds to a
// couple of minutes. Returns the raw status_code, throws if Instagram gave up.
export async function getContainerStatus(accessToken, containerId) {
  const url = `${GRAPH}/${containerId}?fields=status_code,status&access_token=${encodeURIComponent(accessToken)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) throw new Error(`Status check failed: ${JSON.stringify(data)}`);
  if (data.status_code === "ERROR") {
    throw new Error(`Instagram could not process the video: ${data.status || "no detail given"}`);
  }
  return data.status_code; // FINISHED | IN_PROGRESS | PUBLISHED | EXPIRED
}

// Creates (but does not publish) a Reel or Story container. Split out from
// publishToInstagram because video needs the two-step treatment above — the
// caller creates the container, then publishes it once it's FINISHED.
export async function createVideoContainer({ igUserId, accessToken, videoUrl, imageUrl, mediaType, caption }) {
  if (mediaType === "STORIES") {
    // Stories take no caption and no alt text — Instagram's API accepts
    // neither on a Story container.
    if (videoUrl) {
      return createContainer(igUserId, accessToken, { media_type: "STORIES", video_url: videoUrl });
    }
    if (!imageUrl) throw new Error("A Story needs either a video or an image");
    return createContainer(igUserId, accessToken, { media_type: "STORIES", image_url: imageUrl });
  }

  if (!videoUrl) throw new Error("A Reel needs a video URL");
  return createContainer(igUserId, accessToken, {
    media_type: "REELS",
    video_url: videoUrl,
    caption: caption || "",
  });
}

// Publishes either a single image or a carousel (2-10 images), based on how
// many image URLs are provided. Used by both api/instagram-publish.js
// (manual "publish now") and api/instagram-process-queue.js (the automatic
// background job) — one implementation, so they can never drift apart.
//
// altText applies to a single image; altTexts is one entry per carousel slide,
// in the same order as imageUrls. Both are optional — a missing entry just
// means that image goes out without alt text, exactly as before.
export async function publishToInstagram({ igUserId, accessToken, imageUrls, caption, altText, altTexts }) {
  const urls = Array.isArray(imageUrls) ? imageUrls : [imageUrls];
  if (urls.length === 0 || !urls[0]) {
    throw new Error("At least one image URL is required");
  }
  if (urls.length > 10) {
    throw new Error("Instagram carousels support a maximum of 10 images");
  }

  if (urls.length === 1) {
    const singleAlt = altText || (Array.isArray(altTexts) ? altTexts[0] : null);
    const containerId = await createContainer(igUserId, accessToken, {
      image_url: urls[0],
      caption: caption || "",
      ...(singleAlt ? { alt_text: singleAlt } : {}),
    });
    return publishContainer(igUserId, accessToken, containerId);
  }

  // Carousel: one child container per image (no caption on children), then
  // a parent container referencing all children (with the real caption).
  // Alt text belongs on the children — the parent doesn't accept it.
  const childIds = [];
  for (let i = 0; i < urls.length; i++) {
    const slideAlt = Array.isArray(altTexts) ? altTexts[i] : null;
    const childId = await createContainer(igUserId, accessToken, {
      image_url: urls[i],
      is_carousel_item: true,
      ...(slideAlt ? { alt_text: slideAlt } : {}),
    });
    childIds.push(childId);
  }

  const parentId = await createContainer(igUserId, accessToken, {
    media_type: "CAROUSEL",
    children: childIds,
    caption: caption || "",
  });

  return publishContainer(igUserId, accessToken, parentId);
}
