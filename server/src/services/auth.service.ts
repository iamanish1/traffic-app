import { FilterQuery } from "mongoose";

import { UserDocument, UserModel, UserRole } from "../models/user.model";
import { comparePassword, hashPassword } from "../utils/password";
import { createHttpError } from "../utils/http-error";
import { signJwt } from "../utils/token";

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

interface LoginInput {
  email: string;
  password: string;
}

export const authService = {
  async register(input: RegisterInput) {
    const exists = await UserModel.findOne({ email: input.email.toLowerCase() });
    if (exists) {
      throw createHttpError(409, "Email already in use");
    }

    const passwordHash = await hashPassword(input.password);
    const user = await UserModel.create({
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash,
      role: input.role,
    });

    const token = signJwt(user);
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    };
  },

  async login(input: LoginInput) {
    const user = await UserModel.findOne({ email: input.email.toLowerCase() });
    if (!user) {
      throw createHttpError(401, "Invalid credentials");
    }

    const isValid = await comparePassword(input.password, user.passwordHash);
    if (!isValid) {
      throw createHttpError(401, "Invalid credentials");
    }

    const token = signJwt(user);
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    };
  },

  async getProfile(query: FilterQuery<UserDocument>) {
    const user = await UserModel.findOne(query).select("_id name email role createdAt updatedAt").lean();
    return user
      ? {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        }
      : null;
  },
};


