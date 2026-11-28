import type { UserRole } from "../modules/auth/auth.interface";

import type { Response, Request, NextFunction, RequestHandler } from "express";
import { AppError } from "../utils/AppError";
import { jwtHelper } from "../utils/tokenHelper";
import { pool } from "../config/db";

const auth = (...roles: UserRole[]): RequestHandler => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = req.headers.authorization;
      const token = data?.startsWith("Bearer") ? data.split(" ")[1] : data;
      if (!token) throw new AppError(401, "Unauthorized");
      const decoded =  jwtHelper.verifyToken(token);
      const user = await pool.query(`SELECT id,role FROM users WHERE id=$1`, [
        decoded.id,
      ]);
      if (user.rowCount === 0) {
        throw new AppError(401, "Unauthorized");
      }

      if (roles.length > 0 && !roles.includes(user.rows[0].role)) {
        throw new AppError(403, "Unauthorized");
      }

      req.user = { id: user.rows[0].id, role: user.rows[0].role };
      next();
    } catch (error) {
      next(error);
    }
  };
};

export default auth;
