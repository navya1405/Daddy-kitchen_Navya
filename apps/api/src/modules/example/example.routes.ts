import { Router, type Router as ExpressRouter } from "express";

export const exampleRouter: ExpressRouter = Router();

/**
 * @openapi
 * /example:
 *   get:
 *     tags: [Example]
 *     summary: Example endpoint
 *     responses:
 *       200:
 *         description: Example response.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ExampleHelloResponse'
 */
exampleRouter.get("/", (_req, res) => {
  res.status(200).json({ message: "Hello there " });
});
