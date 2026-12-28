// Routes /auth/v1 to Supabase Auth and /rest/v1 to PostgREST, like the hosted API gateway.
import http from "node:http";

const routes = { "/auth/v1": 9999, "/rest/v1": 3001 };

http
  .createServer((req, res) => {
    const prefix = Object.keys(routes).find((p) => req.url.startsWith(p));
    if (!prefix) return res.writeHead(404).end();
    const upstream = http.request(
      { port: routes[prefix], path: req.url.slice(prefix.length) || "/", method: req.method, headers: req.headers },
      (r) => {
        res.writeHead(r.statusCode, r.headers);
        r.pipe(res);
      },
    );
    upstream.on("error", () => res.writeHead(502).end());
    req.pipe(upstream);
  })
  .listen(54321);
