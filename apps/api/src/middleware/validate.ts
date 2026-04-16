import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

export function validate(schemas: {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}) {
  return function validationMiddleware(
    req: Request,
    _res: Response,
    next: NextFunction,
  ) {
    req.validated = {};

    if (schemas.body) {
      req.validated.body = schemas.body.parse(req.body);
    }

    if (schemas.params) {
      req.validated.params = schemas.params.parse(req.params);
    }

    if (schemas.query) {
      req.validated.query = schemas.query.parse(req.query);
    }

    next();
  };
}
