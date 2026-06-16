import { Router, type IRouter } from "express";

const router: IRouter = Router();

const ALLOWED_HOSTS = ["signasl.org", "www.signasl.org", "signingsavvy.com", "www.signingsavvy.com"];
const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);
const MAX_REDIRECTS = 5;

function isAllowedUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return ALLOWED_PROTOCOLS.has(parsed.protocol) && ALLOWED_HOSTS.includes(parsed.hostname);
  } catch {
    return false;
  }
}

async function fetchWithSafeRedirects(url: string, headers: Record<string, string>): Promise<Response> {
  let currentUrl = url;
  let redirectsLeft = MAX_REDIRECTS;

  while (true) {
    const response = await fetch(currentUrl, {
      redirect: "manual",
      headers,
    });

    const isRedirect = response.status >= 300 && response.status < 400;

    if (!isRedirect) {
      return response;
    }

    if (redirectsLeft <= 0) {
      throw new Error("Too many redirects");
    }

    const location = response.headers.get("location");
    if (!location) {
      throw new Error("Redirect with no Location header");
    }

    const resolvedLocation = new URL(location, currentUrl).toString();

    if (!isAllowedUrl(resolvedLocation)) {
      throw new Error(`Redirect target not allowed: ${resolvedLocation}`);
    }

    currentUrl = resolvedLocation;
    redirectsLeft--;
  }
}

router.get("/images/proxy", async (req, res) => {
  const { url } = req.query;

  if (!url || typeof url !== "string") {
    res.status(400).json({ error: "Missing url query parameter" });
    return;
  }

  if (!isAllowedUrl(url)) {
    res.status(403).json({ error: "Domain not allowed" });
    return;
  }

  try {
    const response = await fetchWithSafeRedirects(url, {
      "Referer": "https://www.signasl.org/",
      "User-Agent": "Mozilla/5.0 (compatible; HandTalkProxy/1.0)",
    });

    if (!response.ok) {
      res.status(response.status).json({ error: "Failed to fetch image" });
      return;
    }

    const contentType = response.headers.get("content-type") ?? "image/jpeg";
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=86400");

    const arrayBuffer = await response.arrayBuffer();
    res.send(Buffer.from(arrayBuffer));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to proxy image";
    const isAllowlistViolation = message.startsWith("Redirect target not allowed");
    res.status(isAllowlistViolation ? 403 : 502).json({ error: message });
  }
});

export default router;
