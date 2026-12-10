import { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";

export function notFoundMiddleware(
  _req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(new AppError(404, "ROUTE_NOT_FOUND", "La route demandée n'existe pas."));
}
