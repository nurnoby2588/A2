import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";
import sendResponse from "../utils/sendResponse";
import { ZodError } from "zod";

const globalError = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (err instanceof AppError) {
    return sendResponse.error(res, err.statusCode, err.message, err.errors);
  }
  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return sendResponse.error(res, 400, "Validation Error", errors);
  }

  if (err instanceof SyntaxError && "body" in err) {
    return sendResponse.error(res, 400, "Invalid JSON body");
  }
  console.error(err);
  return sendResponse.error(res, 500, "Internal Server Error");
};

export default globalError;
