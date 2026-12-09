import crypto from "node:crypto";

import jwt from "jsonwebtoken";

import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";

// ----------------------------

const JWT_ALGORITHM = env.jwt.jwt_algorithm;
const MS_PER_DAY = env.jwt.ms_per_day;

// -----------------------------

export interface AccessTokenPayload {
    sub: string; // matricule
    sid: number; // id de l'AuthSession
}

export interface TokenPair {
    accessToken: string;  // token d'access
    refreshToken: string; // token de refresh
}

export interface DeviceInfo {
    deviceKey: string; // token FCM
    deviceName?: string; // nom du device
}

export class InvalidTokenError extends Error {
    constructor(message = "Token invalide ou expiré.") {
        super(message);
        this.name = "InvalidTokenError";
    }
}

// -------------------------------

function hashToken(token: string): string {
    return crypto.createHash("sha256").update(token).digest("hex");
}

function generateRefreshToken(): string {
    return crypto.randomBytes(48).toString("base64url");
}

function computeRefreshExpiry(): Date {
    return new Date(Date.now() + env.jwt.refreshTokenTtlDays * MS_PER_DAY);
}

// ---------------------------------

function generateAccessToken(registrationNumber: string, sessionId: number): string {
    return jwt.sign({ sid: sessionId }, env.jwt.secret, {
        algorithm: JWT_ALGORITHM,
        subject: registrationNumber,
        expiresIn: env.jwt.accessTokenTtlSeconds,
    });
}

function verifyAccessToken(token: string): AccessTokenPayload {
    try {
        const payload = jwt.verify(token, env.jwt.secret, { algorithms: [JWT_ALGORITHM] });

        if (typeof payload === "string" || !payload.sub || typeof payload.sid !== "number") {
            throw new InvalidTokenError();
        }

        return { sub: payload.sub, sid: payload.sid };
    } catch {
        throw new InvalidTokenError();
    }
}

async function createSession(registrationNumber: string, device: DeviceInfo): Promise<TokenPair> {
    const refreshToken = generateRefreshToken();

    const session = await prisma.$transaction(async (tx) => {
        await tx.authSession.updateMany({
            where: { deviceKey: device.deviceKey, revokedAt: null },
            data: { revokedAt: new Date() },
        });

        return tx.authSession.create({
            data: {
                matricul: registrationNumber,
                deviceKey: device.deviceKey,
                deviceName: device.deviceName,
                refreshTokenHash: hashToken(refreshToken),
                expiresAt: computeRefreshExpiry(),
            },
            select: { id: true },
        });
    });

    return { accessToken: generateAccessToken(registrationNumber, session.id), refreshToken };
}

async function rotateRefreshToken(refreshToken: string): Promise<TokenPair> {
    const oldHash = hashToken(refreshToken);
    const newRefreshToken = generateRefreshToken();
    const newHash = hashToken(newRefreshToken);
    const now = new Date();

    const { count } = await prisma.authSession.updateMany({
        where: { refreshTokenHash: oldHash, revokedAt: null, expiresAt: { gt: now } },
        data: { refreshTokenHash: newHash, lastUsedAt: now, expiresAt: computeRefreshExpiry() },
    });

    if (count === 0) {
        throw new InvalidTokenError();
    }

    const session = await prisma.authSession.findUniqueOrThrow({
        where: { refreshTokenHash: newHash },
        select: { id: true, matricul: true },
    });

    return {
        accessToken: generateAccessToken(session.matricul, session.id),
        refreshToken: newRefreshToken,
    };
}

// Vérifie qu'un refresh token correspond à une session active, sans le faire tourner.
async function verifyRefreshToken(refreshToken: string): Promise<AccessTokenPayload> {
    const session = await prisma.authSession.findFirst({
        where: {
            refreshTokenHash: hashToken(refreshToken),
            revokedAt: null,
            expiresAt: { gt: new Date() },
        },
        select: { id: true, matricul: true },
    });

    if (!session) {
        throw new InvalidTokenError();
    }

    return { sid: session.id, sub: session.matricul };
}

async function revokeSession(refreshToken: string): Promise<void> {
    await prisma.authSession.updateMany({
        where: { refreshTokenHash: hashToken(refreshToken), revokedAt: null },
        data: { revokedAt: new Date() },
    });
}

async function revokeAllSessions(registrationNumber: string): Promise<void> {
    await prisma.authSession.updateMany({
        where: { matricul: registrationNumber, revokedAt: null },
        data: { revokedAt: new Date() },
    });
}

async function updateDeviceKey(sessionId: number, deviceKey: string): Promise<void> {
    await prisma.authSession.updateMany({
        where: { id: sessionId, revokedAt: null },
        data: { deviceKey },
    });
}

export const tokenService = {
    verifyAccessToken,
    createSession,
    rotateRefreshToken,
    revokeSession,
    revokeAllSessions,
    updateDeviceKey,
    verifyRefreshToken,
};