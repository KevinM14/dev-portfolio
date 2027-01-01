// EXCERPT: Cloudflare Worker that serves the game's static files.
// Static assets are bound as ASSETS in wrangler config; this adds cache and
// security headers on top. Deploy with `npx wrangler deploy` from your own account.

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    const { pathname } = new URL(request.url);

    if (/\.(png|js|css|ogg|woff2)$/.test(pathname)) {
      headers.set("cache-control", "public, max-age=86400");
    }
    headers.set("x-content-type-options", "nosniff");
    headers.set("referrer-policy", "no-referrer");
    headers.set(
      "content-security-policy",
      "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'",
    );
    return new Response(response.body, { status: response.status, headers });
  },
};
