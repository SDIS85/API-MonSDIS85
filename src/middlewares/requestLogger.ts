// FICHIER TEMPORAIRE A SUPPRIMER

import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

const BEARER_PREFIX = "Bearer ";

// Affiche seulement la fin du token : assez pour le reconnaître, pas assez pour le réutiliser
function maskToken(token: string): string {
    if (token.length <= 10) {
        return "***";
    }
    return `…${token.slice(-6)}`;
}

function readStringField(source: unknown, field: string): string | null {
    if (typeof source !== "object" || source === null) {
        return null;
    }
    const value = (source as Record<string, unknown>)[field];
    return typeof value === "string" ? value : null;
}

// Décode le JWT SANS le vérifier (la vérification reste le rôle de requireAuth)
function describeAccessToken(authorization: string | undefined): string | null {
    if (!authorization) {
        return null;
    }
    if (!authorization.startsWith(BEARER_PREFIX)) {
        return "auth=format invalide";
    }

    const accessToken = authorization.slice(BEARER_PREFIX.length).trim();
    const payload = jwt.decode(accessToken);

    if (!payload || typeof payload === "string") {
        return `access=${maskToken(accessToken)} (illisible)`;
    }

    const details = [`access=${maskToken(accessToken)}`, `sub=${payload.sub}`, `sid=${payload.sid}`];

    if (payload.exp) {
        const secondsLeft = payload.exp - Math.floor(Date.now() / 1000);
        details.push(secondsLeft > 0 ? `expire dans ${secondsLeft}s` : `EXPIRÉ depuis ${-secondsLeft}s`);
    }

    return details.join(" ");
}

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
    const startTime = process.hrtime.bigint();

    // On intercepte res.json pour voir les tokens renvoyés (login / refresh)
    let issuedTokens: string | null = null;
    const originalJson = res.json.bind(res);
    res.json = (responseBody: unknown) => {
        const newAccessToken = readStringField(responseBody, "accessToken");
        const newRefreshToken = readStringField(responseBody, "refreshToken");
        if (newAccessToken || newRefreshToken) {
            issuedTokens = `émis: access=${newAccessToken ? maskToken(newAccessToken) : "-"} refresh=${newRefreshToken ? maskToken(newRefreshToken) : "-"
                }`;
        }
        return originalJson(responseBody);
    };

    // "finish" = la réponse a été envoyée, on connaît donc le status
    res.on("finish", () => {
        const durationMs = Number(process.hrtime.bigint() - startTime) / 1_000_000;

        const lines = [
            `${req.method} ${req.originalUrl} → ${res.statusCode} (${durationMs.toFixed(1)} ms) ip=${req.ip}`,
        ];

        const accessTokenInfo = describeAccessToken(req.headers.authorization);
        if (accessTokenInfo) {
            lines.push(`  ↳ ${accessTokenInfo}`);
        }

        const sentRefreshToken = readStringField(req.body, "refreshToken");
        if (sentRefreshToken) {
            lines.push(`  ↳ reçu: refresh=${maskToken(sentRefreshToken)}`);
        }

        if (res.locals.registrationNumber) {
            lines.push(`  ↳ authentifié: ${res.locals.registrationNumber} (session ${res.locals.sessionId})`);
        }

        if (issuedTokens) {
            lines.push(`  ↳ ${issuedTokens}`);
        }

        console.log(lines.join("\n"));
    });

    next();
}