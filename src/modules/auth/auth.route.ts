import { Router } from "express";
import validate from "../../middleware/zod.validateRequest";
import { loginSchema, userSchema } from "./auth.validation";
import { authController } from "./auth.controller";

const router = Router();
router.post(
  "/signup",
  validate({ body: userSchema }),
  authController.createUser,
);
router.post("/login", validate({ body: loginSchema }), authController.login);
export const authRouter = router;
