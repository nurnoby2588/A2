import type { UserRole } from "../modules/auth/auth.interface";
import type { Response, Request, NextFunction, RequestHandler } from "express";
import { AppError } from "../utils/AppError";
import { jwtHelper } from "../utils/tokenHelper";
import { authRepository } from "../modules/auth/auth.repository";

const auth = (...roles: UserRole[]): RequestHandler => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = req.headers.authorization;
      const token = data?.startsWith("Bearer") ? data.split(" ")[1] : data;
      if (!token) throw new AppError(401, "Unauthorized");
      const decoded =  jwtHelper.verifyToken(token);
      const user = await authRepository.findById(decoded.id)
      if (!user) {
        throw new AppError(401, "Unauthorized");
      }

      if (roles.length > 0 && !roles.includes(user.role)) {
        throw new AppError(403, "Unauthorized");
      }

      req.user = { id: user.id, role: user.role };
      next();
    } catch (error) {
      next(error);
    }
  };
};

export default auth;
