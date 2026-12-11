// /dl?v=v2  or  /dl?v=v3
// Counts UNIQUE downloads: one user counts one time per version.
// The marker is a cookie that lasts one year.
// The download works even when the counter is not set up.

const FILES = {
  v2: "/duddiV2.exe",
  v3: "/duddiV3.exe",
};

const COOKIE_MAX_AGE = 31536000; // one year

function alreadyCounted(cookieHeader, name) {
  if (!cookieHeader) return false;
  return cookieHeader
    .split(";")
    .some((part) => part.trim().startsWith(name + "="));
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const version = (url.searchParams.get("v") || "").toLowerCase();
  const file = FILES[version];

  if (!file) {
    return new Response("Not found", { status: 404 });
  }

  const cookieName = "duddi_dl_" + version;
  const seen = alreadyCounted(context.request.headers.get("Cookie"), cookieName);

  try {
    const kv = context.env && context.env.DOWNLOADS;
    if (kv) {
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
    }
  } catch (err) {
    // Never block a download because of a counter problem.
  }

  const headers = new Headers({
    Location: new URL(file, url.origin).toString(),
    "Cache-Control": "no-store",
  });

  if (!seen) {
    headers.append(
      "Set-Cookie",
      cookieName + "=1; Path=/; Max-Age=" + COOKIE_MAX_AGE + "; SameSite=Lax; Secure"
    );
  }

  return new Response(null, { status: 302, headers });
}
