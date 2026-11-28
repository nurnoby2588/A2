export const USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer",
} as const;
export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export type IUserResponse = Omit<IUser, "password"> & {
  created_at: Date;
  updated_at: Date;
};

export type ILoginUser = Pick<IUser, "id" | "name" | "email" | "role">;

export interface ILoginResponse {
  token: string;
  user: ILoginUser;
}
