import type { RequestHandler } from "express";
import sendResponse from "../../utils/sendResponse";
import { authService } from "./auth.service";

const createUser: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const result = await authService.createUserIntoDB(req.body);
    sendResponse.created(res, "User registered successfully", result);
  } catch (error) {
    next(error);
  }
};

const login: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const result = await authService.loginUserIntoDB(req.body);
    sendResponse.success(res, "Login successful", result);
  } catch (error) {
    next(error);
  }
};

export const authController = {
  createUser,
  login,
};
