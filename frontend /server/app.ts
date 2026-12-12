import express, { Request, Response, NextFunction } from "express";
import path from "path";
import { createMetadataRouter } from "./metadata/routes";
import { metadataProvider } from "./metadata/tmdbProvider";

export interface CreateAppOptions {
  /** Override whether Vite dev middleware is mounted (set false in API unit tests). */
  enableFrontend?: boolean;
  /** Override allowed CORS origins for testing (defaults to process.env.ALLOWED_ORIGINS). */
  allowedOrigins?: string[];
}

function parseAllowedOrigins(override?: string[]): Set<string> {
  if (override) {
    return new Set(override.map((o) => o.trim()).filter(Boolean));
  }
  const raw = process.env.ALLOWED_ORIGINS || "";
  const list = raw
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  if (process.env.APP_URL && process.env.APP_URL.startsWith("http")) {
    try {
      list.push(new URL(process.env.APP_URL).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }
  return new Set(list);
}

export async function createApp(options: CreateAppOptions = {}): Promise<express.Express> {
  const app = express();
  const isProd = process.env.NODE_ENV === "production";
  const allowedOrigins = parseAllowedOrigins(options.allowedOrigins);

  // Harden Express defaults & support reverse proxies (Cloud Run / Nginx / ALB)
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  // Security headers (preserve iframe embedding compatibility for preview environments)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    if (isProd) {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    next();
  });

  // Strict allowlist-based CORS for /api routes (never wildcard '*' on authenticated endpoints)
  app.use("/api", (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin) {
      const hostOrigin = req.headers.host ? `${req.protocol}://${req.headers.host}` : "";
      const isSameOrigin = origin === hostOrigin;
      const isAllowlisted = allowedOrigins.has(origin);

      if (isSameOrigin || isAllowlisted) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
      } else if (req.method === "OPTIONS") {
        res.status(403).json({
          code: "FORBIDDEN_ORIGIN",
          message: "Origin is not allowed by CORS policy.",
        });
        return;
      }
    }

    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  // Parse JSON payloads with strict size ceiling
  app.use(express.json({ limit: "256kb" }));

  // Health & readiness endpoint (never exposes secrets)
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      environment: isProd ? "production" : "development",
      tmdbConfigured: metadataProvider.isConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  // Licensed Movie Metadata API (TMDB via provider-agnostic adapter)
  app.use("/api/metadata", createMetadataRouter());

  // Return clean JSON 404 for unknown /api/* paths instead of SPA index.html
  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({
      code: "NOT_FOUND",
      message: "API endpoint not found.",
    });
  });

  // Mount frontend middleware or production static assets
  if (options.enableFrontend !== false) {
    if (!isProd) {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.join(process.cwd(), "dist");
      app.use(
        express.static(distPath, {
          maxAge: "7d",
          setHeaders: (res, filePath) => {
            if (filePath.endsWith(".html")) {
              res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
            } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
              res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
            }
          },
        })
      );
      app.get("*", (_req: Request, res: Response) => {
        res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  // Centralized error middleware — prevents Express stack trace leaks
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err && err.type === "entity.parse.failed") {
      res.status(400).json({
        code: "INVALID_JSON",
        message: "Request body must be valid JSON.",
      });
      return;
    }
    if (err && err.type === "entity.too.large") {
      res.status(413).json({
        code: "PAYLOAD_TOO_LARGE",
        message: "Request payload exceeds the allowed size limit.",
      });
      return;
    }
    res.status(500).json({
      code: "INTERNAL_ERROR",
      message: "An unexpected server error occurred.",
    });
  });

  return app;
}
