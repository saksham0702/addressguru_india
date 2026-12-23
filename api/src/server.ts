import type { Server } from "node:http";
import { app } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { disconnectPrisma } from "./lib/prisma.js";

let server: Server | null = null;
let isShuttingDown = false;

async function startServer(): Promise<void> {
  try {
    server = app.listen(env.PORT, () => {
      logger.info(
        {
          port: env.PORT,
          env: env.NODE_ENV,
          node: process.version,
        },
        `AddressGuru API listening on port ${env.PORT}`
      );
    });
  } catch (err) {
    logger.fatal({ err }, "Fatal error starting HTTP server");
    process.exit(1);
  }
}

async function gracefulShutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info({ signal }, `Received ${signal}. Initiating graceful shutdown...`);

  // Force exit after 10 seconds timeout
  const forceExitTimer = setTimeout(() => {
    logger.error("Graceful shutdown timed out. Forcing process termination.");
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server!.close((err) => {
          if (err) return reject(err);
          resolve();
        });
      });
      logger.info("HTTP server stopped accepting new connections.");
    }

    // Disconnect Prisma and PostgreSQL connection pool
    await disconnectPrisma();

    logger.info("Graceful shutdown completed successfully.");
    process.exit(0);
  } catch (err) {
    logger.error({ err }, "Error occurred during graceful shutdown");
    process.exit(1);
  }
}

// Process signal listeners
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

process.on("unhandledRejection", (reason: unknown) => {
  logger.error({ reason }, "Unhandled promise rejection detected");
});

process.on("uncaughtException", (error: Error) => {
  logger.fatal({ error }, "Uncaught exception detected. Shutting down.");
  gracefulShutdown("uncaughtException");
});

// Launch server
startServer();
