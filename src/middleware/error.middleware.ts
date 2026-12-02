import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";
import sendResponse from "../utils/sendResponse";
import { ZodError } from "zod";
import { DatabaseError } from "pg";

const DB_ERRORS: Record<string, { status: number; message: string }> = {
  "23505": { status: 409, message: "email already registered" },
  "22003": { status: 400, message: "Numeric value is out of range" },
  "22021": { status: 400, message: "Input contains invalid characters" },
};

const globalError = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): Response => {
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
  if (err instanceof DatabaseError && err.code) {
    const known = DB_ERRORS[err.code];
    if (known) {
      return sendResponse.error(res, known.status, known.message);
    }
  }
  console.error(err);
  return sendResponse.error(res, 500, "Internal Server Error");
};

export default globalError;
