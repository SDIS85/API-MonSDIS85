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
  },

  apis: [`${sourceRoot}/app.{ts,js}`, `${sourceRoot}/**/*.routes.{ts,js}`],
};

export const swaggerSpec = swaggerJsdoc(options);
