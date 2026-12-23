import type { IncomingMessage, ServerResponse } from "node:http";
import pino from "pino";
import { pinoHttp } from "pino-http";
import { env } from "../config/env.js";
import { SENSITIVE_FIELDS } from "../config/security.js";

const redactPaths = [
  ...SENSITIVE_FIELDS.map((field) => `req.headers["${field}"]`),
  ...SENSITIVE_FIELDS.map((field) => `req.body.${field}`),
  ...SENSITIVE_FIELDS.map((field) => `res.headers["${field}"]`),
  "req.headers.authorization",
  "req.headers.cookie",
];

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: redactPaths,
    censor: "[REDACTED]",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

export const httpLogger = pinoHttp({
  logger,
  genReqId: (req: IncomingMessage) => {
    const rawId = (req as IncomingMessage & { id?: string }).id;
    const headerId = req.headers["x-request-id"];
    if (typeof rawId === "string" && rawId.length > 0) return rawId;
    if (typeof headerId === "string" && headerId.length > 0) return headerId;
    return (req as IncomingMessage & { id?: string }).id || "req-" + Date.now();
  },
  customLogLevel: (_req: IncomingMessage, res: ServerResponse, err?: Error) => {
    if (res.statusCode >= 500 || err) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
  customSuccessMessage: (req: IncomingMessage, res: ServerResponse) =>
    `${req.method} ${req.url} - ${res.statusCode}`,
  customErrorMessage: (req: IncomingMessage, _res: ServerResponse, err: Error) =>
    `${req.method} ${req.url} failed: ${err.message}`,
  autoLogging: {
    ignore: (req: IncomingMessage) => req.url === "/health" || req.url === "/api/v1/health",
  },
});
