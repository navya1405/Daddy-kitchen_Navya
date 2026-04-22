import { Router, type Router as ExpressRouter } from "express";

export const exampleRouter: ExpressRouter = Router();

exampleRouter.get("/", (_req, res) => {
  res.status(200).json({ message: "Hello there " });
});
