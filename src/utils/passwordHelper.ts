import bcrypt from "bcryptjs";

const hashPassword   = async (password: string): Promise<string> => {
  return await bcrypt.hash(password, 10);
};

const comparePassword = async (
  plainPassword: string,
  hashPassword: string,
): Promise<boolean> => {
  return await bcrypt.compare(plainPassword, hashPassword);
};

export const passwordHelper = {
  hashPassword  ,
  comparePassword,
};
