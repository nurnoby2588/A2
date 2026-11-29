import type z from "zod";
import type { Request, Response, NextFunction, RequestHandler } from "express";

interface ValidationSchema {
  body?: z.ZodType;
  params?: z.ZodType;
  query?: z.ZodType;
}

const validate = (schemas: ValidationSchema): RequestHandler => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (schemas.body) {
        req.body = await schemas.body.parseAsync(req.body);
      }
      if (schemas.params) {
        req.params = (await schemas.params.parseAsync(
          req.params,
        )) as Request["params"];
      }

      if (schemas.query) {
        req.query = (await schemas.query.parseAsync(
          req.query,
        )) as Request["query"];
      }
      next();
    } catch (error) {
      next(error);
    }
  };
};

export default validate;
