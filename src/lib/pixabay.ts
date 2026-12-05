export type PixabayPhoto = {
  id: number;
  previewUrl: string;
  webformatUrl: string;
  tags: string;
  author: string;
};

export type PixabayVideo = {
  id: number;
  videoUrl: string;
  thumbnailUrl: string;
  tags: string;
  author: string;
};

function pixabayKey(): string | undefined {
  return process.env.PIXABAY_API_KEY?.trim() || undefined;
}

export function isValidPixabayUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "pixabay.com" ||
        parsed.hostname === "cdn.pixabay.com" ||
        parsed.hostname.endsWith(".pixabay.com"))
    );
  } catch {
    return false;
  }
}

export async function searchPixabayPhotos(query: string, perPage = 6): Promise<PixabayPhoto[]> {
  const key = pixabayKey();
  if (!key) return [];

  const q = query.trim().slice(0, 80) || "car";
  const url = new URL("https://pixabay.com/api/");
  url.searchParams.set("key", key);
  url.searchParams.set("q", q);
  url.searchParams.set("image_type", "photo");
  url.searchParams.set("category", "transportation");
  url.searchParams.set("safesearch", "true");
  url.searchParams.set("per_page", String(Math.min(12, Math.max(1, perPage))));

  try {
    const res = await fetch(url.toString(), {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      hits?: {
        id: number;
        previewURL: string;
        webformatURL: string;
        tags: string;
        user: string;
      }[];
    };
    return (data.hits ?? []).map((h) => ({
      id: h.id,
      previewUrl: h.previewURL,
      webformatUrl: h.webformatURL,
      tags: h.tags,
      author: h.user,
    }));
  } catch {
    return [];
  }
}

export async function searchPixabayVideos(query: string, perPage = 3): Promise<PixabayVideo[]> {
  const key = pixabayKey();
  if (!key) return [];

  const q = query.trim().slice(0, 80) || "car driving";
  const url = new URL("https://pixabay.com/api/videos/");
  url.searchParams.set("key", key);
  url.searchParams.set("q", q);
  url.searchParams.set("category", "transportation");
  url.searchParams.set("safesearch", "true");
  url.searchParams.set("per_page", String(Math.min(6, Math.max(1, perPage))));

  try {
    const res = await fetch(url.toString(), {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      hits?: {
        id: number;
        tags: string;
        user: string;
        videos?: {
          medium?: { url?: string; thumbnail?: string };
          small?: { url?: string; thumbnail?: string };
        };
      }[];
    };
    return (data.hits ?? [])
      .map((h) => {
        const media = h.videos?.medium?.url ? h.videos.medium : h.videos?.small;
        if (!media?.url) return null;
        return {
          id: h.id,
          videoUrl: media.url,
          thumbnailUrl: media.thumbnail ?? "",
          tags: h.tags,
          author: h.user,
        };
      })
      .filter((item): item is PixabayVideo => item !== null);
  } catch {
    return [];
  }
}
