import type { Request, Response, NextFunction } from "express";

import { AppError } from "../../errors/AppError.js";
import { authService } from "./auth.service.js";

interface LoginRequestBody {
  username?: string;
  password?: string;
}

async function login(
  req: Request<unknown, unknown, LoginRequestBody>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { username, password } = req.body ?? {};

    if (
      typeof username !== "string" ||
      username.trim().length === 0 ||
      typeof password !== "string" ||
      password.length === 0
    ) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Identifiant et mot de passe requis.",
      );
    }

    const result = await authService.login(username.trim(), password);

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export const authController = {
  login,
};
