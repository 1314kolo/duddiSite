// /count
// Public total of unique people, V2 and V3 together.
// One person counts one time, also when that person takes both versions.
// The count starts at 0 on the day this page goes live. Older downloads are not in it.
// A broken counter gives 0, so the home page always shows a number.

function answer(total) {
  return new Response(JSON.stringify({ total: total }), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function onRequestGet(context) {
  const kv = context.env && context.env.DOWNLOADS;
  if (!kv) return answer(0);

  try {
    const stored = await kv.get("count:all");
    return answer(Number(stored) || 0);
  } catch (err) {
    return answer(0);
  }
}
