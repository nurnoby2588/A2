import config from "../config/env";
import type { IUser } from "../modules/auth/auth.interface";
import jwt, { type Secret } from "jsonwebtoken";
import { AppError } from "./AppError";

export type TokenPayload = Pick<IUser, "id" | "role">;

const generateToken = (payload: Pick<IUser, "id" | "role">): string => {
  return jwt.sign(payload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in,
  });
};

const verifyToken = (token: string): TokenPayload => {
  try {
    const decode = jwt.verify(token, config.jwt_secret);
    if (typeof decode === "string" || !decode.id || !decode.role) {
      throw new AppError(401, "Unauthorized");
    }
    return { id: decode.id, role: decode.role };
  } catch (error) {
    throw new AppError(401, "Unauthorized");
  }
};

export const jwtHelper = {
  generateToken,
  verifyToken,
};
