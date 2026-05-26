type MetadataResult = {
  source_title?: string | null;
  source_description?: string | null;
  site_name?: string | null;
  thumbnail_url?: string | null;
};

const FETCH_TIMEOUT_MS = 8000;
const MAX_HTML_BYTES = 500_000;

function firstMatch(html: string, patterns: RegExp[]) {
  for (const pattern of patterns) {
    const match = html.match(pattern);
    const value = match?.[1]?.trim();
    if (value) return decodeHtml(value);
  }

  return null;
}

function decodeHtml(value: string) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", "\"")
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

function resolveUrl(value: string | null, baseUrl: string) {
  if (!value) return null;

  try {
    return new URL(value, baseUrl).toString();
  } catch {
    return null;
  }
}

export function getYouTubeVideoId(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      return url.pathname.split("/").filter(Boolean)[0] || null;
    }

    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      if (url.pathname === "/watch") return url.searchParams.get("v");

      const parts = url.pathname.split("/").filter(Boolean);
      if (["embed", "shorts", "live"].includes(parts[0])) return parts[1] || null;
    }
  } catch {
    return null;
  }

  return null;
}

function isXUrl(value: string) {
  try {
    const host = new URL(value).hostname.replace(/^www\./, "");
    return host === "x.com" || host === "twitter.com";
  } catch {
    return false;
  }
}

function parseOgMetadata(html: string, pageUrl: string): MetadataResult {
  const sourceTitle = firstMatch(html, [
    /<meta\s+(?:property|name)=["']og:title["'][^>]*content=["']([^"']+)["'][^>]*>/i,
    /<meta\s+content=["']([^"']+)["'][^>]*(?:property|name)=["']og:title["'][^>]*>/i,
    /<title[^>]*>([^<]+)<\/title>/i
  ]);
  const sourceDescription = firstMatch(html, [
    /<meta\s+(?:property|name)=["']og:description["'][^>]*content=["']([^"']+)["'][^>]*>/i,
    /<meta\s+content=["']([^"']+)["'][^>]*(?:property|name)=["']og:description["'][^>]*>/i,
    /<meta\s+name=["']description["'][^>]*content=["']([^"']+)["'][^>]*>/i,
    /<meta\s+content=["']([^"']+)["'][^>]*name=["']description["'][^>]*>/i
  ]);
  const siteName = firstMatch(html, [
    /<meta\s+(?:property|name)=["']og:site_name["'][^>]*content=["']([^"']+)["'][^>]*>/i,
    /<meta\s+content=["']([^"']+)["'][^>]*(?:property|name)=["']og:site_name["'][^>]*>/i
  ]);
  const image = firstMatch(html, [
    /<meta\s+(?:property|name)=["']og:image(?::secure_url)?["'][^>]*content=["']([^"']+)["'][^>]*>/i,
    /<meta\s+content=["']([^"']+)["'][^>]*(?:property|name)=["']og:image(?::secure_url)?["'][^>]*>/i
  ]);

  return {
    source_title: sourceTitle,
    source_description: sourceDescription,
    site_name: siteName,
    thumbnail_url: resolveUrl(image, pageUrl)
  };
}

export async function fetchItemMetadata(url: string): Promise<MetadataResult> {
  const parsedUrl = new URL(url);

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are supported.");
  }

  const youtubeVideoId = getYouTubeVideoId(url);
  if (youtubeVideoId) {
    return {
      site_name: "YouTube",
      thumbnail_url: `https://img.youtube.com/vi/${youtubeVideoId}/hqdefault.jpg`
    };
  }

  if (isXUrl(url)) {
    throw new Error("X/Twitter previews are not supported yet.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: {
        accept: "text/html,application/xhtml+xml"
      },
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error("Could not fetch the page.");
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
      throw new Error("The URL did not return an HTML page.");
    }

    const html = (await response.text()).slice(0, MAX_HTML_BYTES);
    const metadata = parseOgMetadata(html, url);

    if (!metadata.source_title && !metadata.source_description && !metadata.thumbnail_url && !metadata.site_name) {
      throw new Error("No metadata was found on this page.");
    }

    return metadata;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Metadata fetch timed out.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
