import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";
import { STATUS_CODES } from "node:http";

export function errorMiddleware(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  const isDevelopment = env.nodeEnv === "development";

  let statusCode = 500;
  let code = "INTERNAL_SERVER_ERROR";
  let message = "Une erreur interne est survenue.";

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;
  } else if (typeof error === "object" && error !== null && "type" in error) {
    switch (error.type) {
      case "entity.parse.failed":
        statusCode = 400;
        code = "INVALID_JSON";
        message = "Le corps JSON de la requête est invalide";
        break;
      case "entity.too.large":
        statusCode = 413;
        code = "PAYLOAD_TOO_LARGE";
        message = "Le corps de la requête est trop volumineux.";
        break;
    }
  }

  if (statusCode >= 500) {
    console.error(`[API ERROR] ${statusCode} - ${code}`);

    if (isDevelopment && error instanceof Error) {
      console.error(error.stack);
    }
  }

  res
    .status(statusCode)
    .type("application/problem+json")
    .json({
      type: "about:blank",
      title: STATUS_CODES[statusCode] ?? "Error",
      status: statusCode,
      detail: message,
      code,
    });
}
