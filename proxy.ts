const PUBLIC_PATHS = new Set([
  "/coming-soon.html",
  "/coming-soon.css",
  "/admin.html",
  "/login.html",
  "/app.js",
  "/supabase-client.js",
  "/styles.css"
]);

export default function proxy(request: Request) {
  const url = new URL(request.url);
  const path = url.pathname;

  // Keep the admin studio and its sign-in page reachable.
  // Admin data/actions must still be protected by Supabase RLS.
  if (PUBLIC_PATHS.has(path)) {
    return Response.next ? Response.next() : new Response(null, { status: 204 });
  }

  // Every other route, including old game/profile/signup pages, is closed.
  return Response.redirect(new URL("/coming-soon.html", url), 307);
}
