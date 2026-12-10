import type { Request, Response, NextFunction } from "express";

import { AppError } from "../../errors/AppError.js";
import { authService } from "./auth.service.js";
import { InvalidTokenError } from "./token.service.js";

interface LoginRequestBody {
  username?: unknown;
  password?: unknown;
  deviceKey?: unknown;
  deviceName?: unknown;
}

interface RefreshTokenRequestBody {
  refreshToken?: unknown;
}

interface DeviceKeyRequestBody {
  deviceKey?: unknown;
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

// POST /api/auth/login
async function login(
  req: Request<unknown, unknown, LoginRequestBody>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const username = readString(req.body?.username);
    const password = typeof req.body?.password === "string" ? req.body.password : null;
    const deviceKey = readString(req.body?.deviceKey);
    const deviceName = readString(req.body?.deviceName) ?? undefined;

    if (!username || !password || !deviceKey) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Identifiant, mot de passe et clé requis.",
      );
    }

    const result = await authService.login(username, password, { deviceKey, deviceName });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/refresh
async function refresh(
  req: Request<unknown, unknown, RefreshTokenRequestBody>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const refreshToken = readString(req.body.refreshToken);
    if (!refreshToken) {
      throw new AppError(
        400,
        "REFRESH_TOKEN_MISSING",
        "Refresh token requis."
      );
    }

    const tokens = await authService.refresh(refreshToken);
    res.status(200).json(tokens);
  } catch (error) {
    if (error instanceof InvalidTokenError) {
      throw new AppError(
        401,
        "REFRESH_TOKEN_ERROR",
        "Erreur de Token"
      );
    }
    next(error);
  }
}

// POST /api/auth/verify
async function verify(
  req: Request<unknown, unknown, RefreshTokenRequestBody>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const refreshToken = readString(req.body.refreshToken);
    if (!refreshToken) {
      throw new AppError(
        400,
        "REFRESH_TOKEN_MISSING",
        "Refresh token requis."
      );
    }

    await authService.verifyAuth(refreshToken);
    res.status(202).end();
  } catch (error) {
    if (error instanceof InvalidTokenError) { 
      throw new AppError(
        401,
        "REFRESH_TOKEN_ERROR",
        "Erreur de Token"
      );
    }
    next(error);
  }
}

// POST /api/auth/logout
async function logout(
  req: Request<unknown, unknown, RefreshTokenRequestBody>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const refreshToken = readString(req.body.refreshToken);
    if (refreshToken) {
      await authService.logout(refreshToken);
    }
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

// PUT /api/auth/session/device-key (protégée par requireAuth)
async function updateDeviceKey(
  req: Request<unknown, unknown, DeviceKeyRequestBody>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const deviceKey = readString(req.body.deviceKey);
    if (!deviceKey) {
      throw new AppError(
        400,
        "DEVICE_KEY_MISSING",
        "Clé d'appareil manquante"
      );
    }
    await authService.updateDeviceKey(res.locals.sessionId, deviceKey);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export const authController = {
  login,
  refresh,
  logout,
  updateDeviceKey,
  verify,
};
