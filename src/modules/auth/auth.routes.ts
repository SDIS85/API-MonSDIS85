import { Router } from "express";

import { authController } from "./auth.controller.js";

const router = Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Authentification utilisateur
 *     description: Authentifie un utilisateur via LDAPS avec ses identifiants SDIS.
 *     operationId: login
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - login
 *               - password
 *             properties:
 *               login:
 *                 type: string
 *                 description: Identifiant Active Directory
 *                 example: utilisateur
 *               password:
 *                 type: string
 *                 format: password
 *                 description: Mot de passe Active Directory
 *                 writeOnly: true
 *     responses:
 *       default:
 *         description: Réponse du service d'authentification
 */
router.post(
  "/login",
  // TODO:
  // - ajouter ici la validation du body
  // - ajouter éventuellement un rate limiter spécifique au login
  authController.login,
);

// router.post("/logout", authController.logout);

export default router;
