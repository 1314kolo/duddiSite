// /stats?key=YOUR_SECRET
// Shows unique download counts. Only you know the key.
// Set STATS_KEY in the Pages project. Without it, this page is always 404.

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const secret = context.env && context.env.STATS_KEY;
  const given = url.searchParams.get("key") || "";

  if (!secret || given !== secret) {
    return new Response("Not found", { status: 404 });
  }

  const kv = context.env && context.env.DOWNLOADS;
  if (!kv) {
    return new Response("No DOWNLOADS binding set on this project", { status: 500 });
  }

  const out = {};
  for (const v of ["v2", "v3"]) {
    out[v] = {
      uniqueDownloads: Number((await kv.get("count:" + v)) || "0"),
      allClicks: Number((await kv.get("hits:" + v)) || "0"),
      lastUniqueDownload: (await kv.get("last:" + v)) || null,
    };
  }

  return new Response(JSON.stringify(out, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
