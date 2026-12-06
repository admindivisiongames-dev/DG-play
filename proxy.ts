import { next } from "@vercel/functions";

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
  const path = new URL(request.url).pathname;

  // Admin access remains available; Supabase must enforce admin permissions
  // for every privileged database operation.
  if (PUBLIC_PATHS.has(path)) {
    return next();
  }

  // Close all public app pages and direct routes at the request layer.
  return Response.redirect(new URL("/coming-soon.html", request.url), 307);
}
