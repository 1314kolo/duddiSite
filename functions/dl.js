// /dl?v=v2  or  /dl?v=v3
// Counts UNIQUE downloads: one user counts one time per version.
// The marker is a cookie that lasts one year.
// One address counts only a few clicks a minute, so nobody can raise the numbers.
// The download works even when the counter is not set up.

const FILES = {
  v2: "/duddiV2.exe",
  v3: "/duddiV3.exe",
};

const COOKIE_MAX_AGE = 31536000; // one year
const SITE_COOKIE = "duddi_dl_any"; // one person, both versions together
const MAX_CLICKS = 5; // clicks from one address...
const WINDOW_SECONDS = 60; // ...per this many seconds

// Crawlers, chat previews, monitors and scripts. They are not people.
const BOT_WORDS = [
  "bot", "crawler", "spider", "crawl", "slurp", "scraper", "scraping",
  "headless", "phantom", "lighthouse", "pagespeed", "monitor", "uptime",
  "pingdom", "statuscake", "curl", "wget", "python", "java/", "okhttp",
  "go-http-client", "axios", "node-fetch", "libwww", "httpclient", "postman",
  "facebook", "twitter", "slack", "discord", "telegram", "whatsapp",
  "linkedin", "pinterest", "embedly", "iframely", "reddit", "tumblr",
  "semrush", "ahrefs", "mj12", "dotbot", "petalbot", "bytespider",
  "applebot", "archive.org", "ia_archiver", "preview", "fetcher",
];

function isBot(userAgent) {
  const ua = (userAgent || "").toLowerCase();
  if (!ua) return true; // no user agent: a script, not a browser
  return BOT_WORDS.some((word) => ua.includes(word));
}

function alreadyCounted(cookieHeader, name) {
  if (!cookieHeader) return false;
  return cookieHeader
    .split(";")
    .some((part) => part.trim().startsWith(name + "="));
}

// True when this address already used its clicks in this minute.
async function tooMany(kv, ip) {
  if (!ip) return false; // no address to count: do not block
  const key = "rate:" + ip;
  const used = Number((await kv.get(key)) || "0");
  if (used >= MAX_CLICKS) return true;
  await kv.put(key, String(used + 1), { expirationTtl: WINDOW_SECONDS });
  return false;
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const version = (url.searchParams.get("v") || "").toLowerCase();
  const file = FILES[version];

  if (!file) {
    return new Response("Not found", { status: 404 });
  }

  const cookieName = "duddi_dl_" + version;
  const cookieHeader = context.request.headers.get("Cookie");
  const seen = alreadyCounted(cookieHeader, cookieName);
  const seenAny = alreadyCounted(cookieHeader, SITE_COOKIE);
  const bot = isBot(context.request.headers.get("User-Agent"));
  const ip = context.request.headers.get("CF-Connecting-IP");

  try {
    const kv = context.env && context.env.DOWNLOADS;
    if (kv && !bot && !(await tooMany(kv, ip))) {
      // All clicks.
      const hitsKey = "hits:" + version;
      const hits = Number((await kv.get(hitsKey)) || "0");
      await kv.put(hitsKey, String(hits + 1));

      // Unique downloads only.
      if (!seen) {
        const countKey = "count:" + version;
        const count = Number((await kv.get(countKey)) || "0");
        await kv.put(countKey, String(count + 1));
        await kv.put("last:" + version, new Date().toISOString());
      }

      // Unique people, both versions together.
      if (!seenAny) {
        const all = Number((await kv.get("count:all")) || "0");
        await kv.put("count:all", String(all + 1));
      }
    }
  } catch (err) {
    // Never block a download because of a counter problem.
  }

  const headers = new Headers({
    Location: new URL(file, url.origin).toString(),
    "Cache-Control": "no-store",
  });

  if (!seen && !bot) {
    headers.append(
      "Set-Cookie",
      cookieName + "=1; Path=/; Max-Age=" + COOKIE_MAX_AGE + "; SameSite=Lax; Secure"
    );
  }

  if (!seenAny && !bot) {
    headers.append(
      "Set-Cookie",
      SITE_COOKIE + "=1; Path=/; Max-Age=" + COOKIE_MAX_AGE + "; SameSite=Lax; Secure"
    );
  }

  return new Response(null, { status: 302, headers });
}
