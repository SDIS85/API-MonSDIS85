import type { Request, Response, NextFunction } from "express";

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

// Contrôleur d'authentification.
// POST /api/auth/login
async function login(
  req: Request<unknown, unknown, LoginRequestBody>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const username = readString(req.body.username);
    const password = typeof req.body.password === "string" ? req.body.password : null;
    const deviceKey = readString(req.body.deviceKey);
    const deviceName = readString(req.body.deviceName) ?? undefined;

    if (!username || !password || !deviceKey) {
      res.status(400).json({ message: "Identifiant, mot de passe et clé requis." });
      return;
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
      res.status(400).json({ message: "Refresh token requis." });
      return;
    }

    const tokens = await authService.refresh(refreshToken);
    res.status(200).json(tokens);
  } catch (error) {
    if (error instanceof InvalidTokenError) {
      res.status(401).json({ message: error.message });
      return;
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
      res.status(400).json({ message: "clé invalide." });
      return;
    }
    await authService.updateDeviceKey(res.locals.sessionId, deviceKey);
    res.status(204).end();
  } catch (error) {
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
      res.status(400).json({ message: "Refresh token requis." });
      return;
    }

    await authService.verifyAuth(refreshToken);
    res.status(202).end();
  } catch (error) {
    if (error instanceof InvalidTokenError) {
      res.status(401).json({ message: error.message });
      return;
    }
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
