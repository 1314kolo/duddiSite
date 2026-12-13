// Adds the moving-dot background to every page, including pages you add later.
// The pages stay the same; this file puts one line in each page as it is sent.

const TAG = '<script src="/net.js" defer></script>';

export async function onRequest(context) {
  const response = await context.next();

  const type = (response.headers.get("Content-Type") || "").toLowerCase();
  if (!type.includes("text/html")) return response; // the .exe files and images go through as they are

  const html = await response.text();

  // Already there: send the page as it was read, do not add the line twice.
  if (html.includes("/net.js")) {
    return new Response(html, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  }

  const page = html.includes("</body>")
    ? html.replace("</body>", TAG + "\n</body>")
    : html + TAG;

  const headers = new Headers(response.headers);
  headers.delete("Content-Length"); // the page is longer now
  headers.delete("ETag"); // so no broken "not changed" answer
  headers.set("Cache-Control", "no-cache");

  return new Response(page, {
    status: response.status,
    statusText: response.statusText,
    headers: headers,
  });
}
