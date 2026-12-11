import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const PORT = Number(process.env.PORT ?? 4173);
const HOST = process.env.HOST ?? "127.0.0.1";
const OUT_DIR = path.resolve(process.cwd(), "out");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".map": "application/json; charset=utf-8",
};

function resolveFile(urlPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPathname);
  } catch {
    return null;
  }

  if (decoded.includes("\0")) return null;

  const normalized = path.posix.normalize(decoded.replace(/\\/g, "/"));
  const rel = normalized.replace(/^\/+/, "");
  const candidates = [];

  if (rel === "") {
    candidates.push(path.join(OUT_DIR, "index.html"));
  } else {
    const exact = path.join(OUT_DIR, rel);
    candidates.push(exact);
    candidates.push(`${exact}.html`);
    candidates.push(path.join(exact, "index.html"));
  }

  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (resolved !== OUT_DIR && !resolved.startsWith(OUT_DIR + path.sep)) continue;
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      return resolved;
    }
  }
  return null;
}

const server = http.createServer((req, res) => {
  const method = req.method ?? "GET";
  if (method !== "GET" && method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }

  const urlObj = new URL(req.url ?? "/", `http://${HOST}:${PORT}`);
  const filePath = resolveFile(urlObj.pathname);

  if (!filePath) {
    const notFoundPage = path.join(OUT_DIR, "404.html");
    if (fs.existsSync(notFoundPage)) {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      if (method === "HEAD") {
        res.end();
      } else {
        fs.createReadStream(notFoundPage).pipe(res);
      }
      return;
    }
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? "application/octet-stream";

  res.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": "no-cache",
  });

  if (method === "HEAD") {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`Serving out/ at http://${HOST}:${PORT}`);
});
