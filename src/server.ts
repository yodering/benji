import { extname, join, normalize, relative } from "node:path";

const root = process.cwd();
const preferredPort = Number(process.env.PORT || 5173);

const mimeTypes: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

function resolvePath(base: string, pathname: string) {
  const requested = pathname === "/" ? "/index.html" : decodeURIComponent(pathname);
  const filePath = normalize(join(base, requested));
  const pathFromBase = relative(base, filePath);

  if (pathFromBase.startsWith("..") || pathFromBase.startsWith("/")) {
    return null;
  }

  return filePath;
}

const handler = {
  async fetch(request: Request) {
    const url = new URL(request.url);
    const filePath = resolvePath(root, url.pathname);
    const publicPath = resolvePath(join(root, "public"), url.pathname);

    if (!filePath || !publicPath) {
      return new Response("Not found", { status: 404 });
    }

    let file = Bun.file(filePath);
    let activePath = filePath;

    if (!(await file.exists())) {
      file = Bun.file(publicPath);
      activePath = publicPath;
    }

    if (!(await file.exists())) {
      if (extname(filePath)) {
        return new Response("Not found", { status: 404 });
      }

      const fallback = Bun.file(join(root, "index.html"));
      return new Response(fallback, {
        headers: { "content-type": mimeTypes[".html"] },
      });
    }

    const contentType = mimeTypes[extname(activePath)] || "application/octet-stream";
    return new Response(file, {
      headers: { "content-type": contentType },
    });
  },
};

let server: ReturnType<typeof Bun.serve> | null = null;
let activePort = preferredPort;

for (let offset = 0; offset < 20; offset += 1) {
  const port = preferredPort + offset;

  try {
    server = Bun.serve({ port, ...handler });
    activePort = port;
    break;
  } catch (error) {
    const isPortInUse = error instanceof Error && "code" in error && error.code === "EADDRINUSE";

    if (!isPortInUse) {
      throw error;
    }
  }
}

if (!server) {
  throw new Error(`No available port found from ${preferredPort} to ${preferredPort + 19}.`);
}

console.log(`Portfolio site running at http://localhost:${activePort}`);
