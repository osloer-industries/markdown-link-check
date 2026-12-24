import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import express, { type Express } from "express";

const fixtureDir =
  process.platform === "win32"
    ? path.dirname(fileURLToPath(import.meta.url)).replace(/\\/g, "/")
    : path.dirname(fileURLToPath(import.meta.url));

export interface LocalHttpServer {
  readonly baseUrl: string;
  readonly close: () => Promise<void>;
}

export function fixturePath(...segments: string[]): string {
  return path.join(fixtureDir, "..", ...segments);
}

/**
 * Deterministic localhost HTTP server for markdown-link-check e2e tests.
 */
export async function startLocalHttpServer(): Promise<LocalHttpServer> {
  const app: Express = express();

  app.head("/nohead", (_req, res) => {
    res.sendStatus(405);
  });
  app.get("/nohead", (_req, res) => {
    res.sendStatus(200);
  });

  app.get("/ok", (_req, res) => {
    res.sendStatus(200);
  });

  app.get("/ok-path", (_req, res) => {
    res.sendStatus(200);
  });

  app.get("/partial", (_req, res) => {
    res.sendStatus(206);
  });

  app.get("/missing", (_req, res) => {
    res.sendStatus(404);
  });

  app.get("/error", (_req, res) => {
    res.sendStatus(500);
  });

  app.get("/basic-auth", (req, res) => {
    if (req.headers.authorization === "Basic Zm9vOmJhcg==") {
      res.sendStatus(200);
      return;
    }
    res.sendStatus(401);
  });

  app.get("/hello.jpg", (_req, res) => {
    res.sendFile("hello.jpg", { root: fixturePath(), dotfiles: "deny" });
  });

  const server = http.createServer(app);

  await new Promise<void>((resolve, reject) => {
    server.listen(0, "127.0.0.1", (err?: Error) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
  });

  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("Expected server to listen on a TCP port");
  }

  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => {
          if (err) {
            reject(err);
            return;
          }
          resolve();
        });
      }),
  };
}