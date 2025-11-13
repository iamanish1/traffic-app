import { UserDocument } from "../models/user.model";

declare global {
  namespace Express {
    interface Request {
      user?: Pick<UserDocument, "_id" | "email" | "role" | "name">;
    }
  }
}

export {};


