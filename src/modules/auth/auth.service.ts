import { AppError } from "../../utils/AppError";
import { passwordHelper } from "../../utils/passwordHelper";
import { jwtHelper } from "../../utils/tokenHelper";
import type { ILoginResponse, IUserResponse } from "./auth.interface";
import { authRepository } from "./auth.repository";
import type { ILoginPayload, IUserPayload } from "./auth.validation";

const createUserIntoDB = async (payload: IUserPayload): Promise<IUserResponse> => {
  const { name, email, password, role } = payload;

  const existingUser = await authRepository.findByEmail(email);

  if (existingUser) {
    throw new AppError(409, "email already registered");
  }
  const hashedPassword = await passwordHelper.hashPassword (password);
  return authRepository.create(name, email, hashedPassword, role);
};

const loginUserIntoDB = async (payload: ILoginPayload):Promise<ILoginResponse> => {
  const { email, password } = payload;

  const existingUser = await authRepository.findByEmail(email);
  if (!existingUser) {
    throw new AppError(401, "Invalid email or password");
  }

  const isMatch = await passwordHelper.comparePassword(
    password,
    existingUser.password,
  );
  if (!isMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  const jwtPayload = {
    id: existingUser.id,
    role: existingUser.role,
  };
  const token =  jwtHelper.generateToken(jwtPayload);

  return {
    token,
    user: {
      id: existingUser.id,
      name: existingUser.name,
      email: existingUser.email,
      role: existingUser.role,
    },
  };
};

export const authService = {
  createUserIntoDB,
  loginUserIntoDB,
};
