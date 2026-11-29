import type { Response } from "express";
import type { FieldError } from "./AppError";

const sendResponse = {
  success: <T>(res: Response, message: string, data: T): Response => {
    return res.status(200).json({
      success: true,
      message,
      data,
    });
  },
  created: <T>(res: Response, message: string, data: T): Response => {
    return res.status(201).json({
      success: true,
      message,
      data,
    });
  },
  error: (
    res: Response,
    statusCode: number,
    message: string,
    errors?: FieldError[],
  ): Response => {
    return res.status(statusCode).json({
      success: false,
      message,
      ...(errors && { errors }),
    });
  },
};

export default sendResponse;
