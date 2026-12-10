import { Router } from "express";

import { authController } from "./auth.controller.js";
import { requireAuth } from "../../middlewares/requireAuth.js";

const router = Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Authentification utilisateur
 *     description: Authentifie un utilisateur via LDAPS avec ses identifiants SDIS et ouvre une session liée à l'appareil.
 *     operationId: login
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - password
 *               - deviceKey
 *             properties:
 *               username:
 *                 type: string
 *                 description: Identifiant Active Directory
 *                 example: utilisateur
 *               password:
 *                 type: string
 *                 format: password
 *                 description: Mot de passe Active Directory
 *                 writeOnly: true
 *               deviceKey:
 *                 type: string
 *                 description: Token FCM de l'appareil
 *               deviceName:
 *                 type: string
 *                 description: Nom de l'appareil (optionnel)
 *                 example: Pixel 8
 *     responses:
 *       200:
 *         description: Authentification réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *       400:
 *         description: Identifiant, mot de passe ou clé manquant
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Erreur serveur (identifiants invalides, LDAP indisponible… tant que le handler d'erreurs n'existe pas)
 */
router.post(
  "/login",
  // TODO:
  // - ajouter ici la validation du body
  // - ajouter éventuellement un rate limiter spécifique au login
  authController.login,
);

/**
 * @openapi
 * /api/auth/refresh:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Renouvellement des tokens
 *     description: Échange un refresh token valide contre une nouvelle paire de tokens (l'ancien refresh token est invalidé).
 *     operationId: refresh
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RefreshTokenRequest'
 *     responses:
 *       200:
 *         description: Nouvelle paire de tokens
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TokenPair'
 *       400:
 *         description: Refresh token manquant
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Refresh token invalide ou expiré
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/refresh", authController.refresh);

/**
 * @openapi
 * /api/auth/logout:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Déconnexion
 *     description: Révoque la session associée au refresh token. Répond 204 même si aucun token n'est fourni.
 *     operationId: logout
 *     security: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RefreshTokenRequest'
 *     responses:
 *       204:
 *         description: Session révoquée
 */
router.post("/logout", authController.logout);

/**
 * @openapi
 * /api/auth/session/device-key:
 *   put:
 *     tags:
 *       - Auth
 *     summary: Mise à jour de la clé de l'appareil
 *     description: Met à jour le token FCM de la session courante.
 *     operationId: updateDeviceKey
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - deviceKey
 *             properties:
 *               deviceKey:
 *                 type: string
 *                 description: Nouveau token FCM
 *     responses:
 *       204:
 *         description: Clé mise à jour
 *       400:
 *         description: Clé invalide
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Access token absent, invalide ou expiré
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put("/session/device-key", requireAuth, authController.updateDeviceKey);

/**
 * @openapi
 * /api/auth/verify:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Vérification de session
 *     description: Vérifie que le refresh token stocké sur l'appareil correspond à une session active en base. Ne fait pas tourner le token.
 *     operationId: verify
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RefreshTokenRequest'
 *     responses:
 *       202:
 *         description: Session valide
 *       400:
 *         description: Refresh token manquant
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Refresh token invalide, révoqué ou expiré
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/verify", authController.verify);

export default router;
