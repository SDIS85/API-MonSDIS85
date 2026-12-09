import swaggerJsdoc from "swagger-jsdoc";
import path from "node:path";

const sourceRoot = path.resolve(__dirname, "..").replaceAll("\\", "/");

const options: swaggerJsdoc.Options = {
  failOnErrors: true,

  definition: {
    openapi: "3.0.3",

    info: {
      title: "Mon SDIS 85 - API",
      version: "1.0.0",
      description: "Documentation de l'API Mon SDIS 85",
    },

    servers: [
      {
        url: "/",
        description: "Serveur actuel",
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Access token obtenu via /api/auth/login ou /api/auth/refresh",
        },
      },
      schemas: {
        ErrorResponse: {
          type: "object",
          properties: {
            message: { type: "string", example: "Token invalide ou expiré." },
          },
        },
        TokenPair: {
          type: "object",
          properties: {
            accessToken: { type: "string", example: "eyJhbGciOiJIUzI1NiIs..." },
            refreshToken: { type: "string", example: "d1f3c9..." },
          },
        },
        AuthenticatedUser: {
          type: "object",
          properties: {
            username: { type: "string", example: "jdupont" },
            matricul: { type: "string", example: "12345" },
            displayName: { type: "string", example: "Jean Dupont" },
            firstName: { type: "string", example: "Jean" },
            lastName: { type: "string", example: "Dupont" },
            email: { type: "string", format: "email", example: "jean.dupont@sdis85.fr" },
          },
        },
        LoginResponse: {
          allOf: [
            { $ref: "#/components/schemas/TokenPair" },
            {
              type: "object",
              properties: {
                user: { $ref: "#/components/schemas/AuthenticatedUser" },
              },
            },
          ],
        },
        RefreshTokenRequest: {
          type: "object",
          required: ["refreshToken"],
          properties: {
            refreshToken: { type: "string" },
          },
        },
      },
    },
  },

  apis: [`${sourceRoot}/app.{ts,js}`, `${sourceRoot}/**/*.routes.{ts,js}`],
  
};

export const swaggerSpec = swaggerJsdoc(options);
