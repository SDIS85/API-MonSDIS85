import type { NextFunction, Request, Response } from "express";

import { tokenService } from "../modules/auth/token.service.js";

const BEARER_PREFIX = "Bearer ";


export function requireAuth(req: Request, res: Response, next: NextFunction) {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith(BEARER_PREFIX)) {
        res.status(401).json({ message: "Authentification requise." });
        return;
    }

    const accessToken = authorization.slice(BEARER_PREFIX.length).trim();

    try {
        const payload = tokenService.verifyAccessToken(accessToken);
        res.locals.registrationNumber = payload.sub;
        res.locals.sessionId = payload.sid;
        next();
    } catch {
        res.status(401).json({ message: "Token invalide ou expiré." });
    }
}