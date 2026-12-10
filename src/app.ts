import cors from "cors";
import express from "express";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger.js";
import "dotenv/config";

import { errorMiddleware } from "./middlewares/error.middleware.js";
import { notFoundMiddleware } from "./middlewares/notFound.middleware.js";
import authRoutes from "./modules/auth/auth.routes.js";

// A SUPPRIMER
import { requestLogger } from "./middlewares/requestLogger.js";
import { env } from "./config/env.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

if (env.nodeEnv == 'development') {
  app.use(requestLogger);
}

// Swagger
app.use(
  "/api/docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "Mon SDIS 85 - API",
    swaggerOptions: {
      validatorUrl: null,
    },
  }),
);

app.get("/api/docs.json", (_req, res) => {
  res.json(swaggerSpec);
});

/**
 * @openapi
 * /health:
 *   get:
 *     tags:
 *       - System
 *     summary: Vérification de l'état de l'API
 *     description: Permet de vérifier que l'API est opérationnelle.
 *     responses:
 *       200:
 *         description: API opérationnelle
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *                 service:
 *                   type: string
 *                   example: mon-sdis85-api
 */
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "mon-sdis85-api",
  });
});

app.use("/api/auth", authRoutes);

app.use(notFoundMiddleware);

app.use(errorMiddleware);

export default app;
