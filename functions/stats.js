// /stats?key=YOUR_SECRET
// Private download numbers, in the same look as the download page.
// Set STATS_KEY in the Pages project. Without it, this page is always 404.

const VERSIONS = [
  { id: "v2", name: "V2", icon: "duddi-v2.png" },
  { id: "v3", name: "V3", icon: "duddi-v3.png" },
];

// Central European Time. Summer time and winter time switch by itself.
const CET = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Berlin",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZoneName: "short",
});

function when(iso) {
  if (!iso) return "no download yet";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "no download yet";
  return CET.format(d);
}

function card(v, unique, clicks, last) {
  return (
    '<div class="download-btn stat-card">' +
    '<span class="size">' + v.name + "</span>" +
    '<img src="' + v.icon + '" alt="Duddi ' + v.name + ' icon">' +
    '<span class="stat-num">' + unique + "</span>" +
    '<span class="size">unique downloads</span>' +
    '<span class="size">' + clicks + " clicks in total</span>" +
    '<span class="size">last: ' + when(last) + "</span>" +
    "</div>"
  );
}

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

  let cards = "";
  for (const v of VERSIONS) {
    const unique = Number((await kv.get("count:" + v.id)) || "0");
    const clicks = Number((await kv.get("hits:" + v.id)) || "0");
    const last = await kv.get("last:" + v.id);
    cards += card(v, unique, clicks, last);
  }

  const html =
    "<!DOCTYPE html>\n" +
    '<html lang="en">\n' +
    "<head>\n" +
    '<meta charset="UTF-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    '<meta name="robots" content="noindex, nofollow">\n' +
    "<title>Duddi Downloads - Numbers</title>\n" +
    '<link rel="icon" type="image/png" href="duddi-256.png?v=3">\n' +
    '<link rel="stylesheet" href="style.css?v=8">\n' +
    "</head>\n" +
    "<body>\n" +
    "  <h1>Downloads</h1>\n\n" +
    '  <div class="buttons">\n' +
    cards +
    "\n  </div>\n\n" +
    '  <p class="note">Only you can see this page. A user counts one time per version, for one year.</p>\n' +
    "</body>\n" +
    "</html>\n";

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
