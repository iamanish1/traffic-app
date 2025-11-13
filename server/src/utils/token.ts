import jwt, { type Secret, type SignOptions } from "jsonwebtoken";

import { appConfig } from "../config/env";
import { UserDocument } from "../models/user.model";

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserDocument["role"];
  name: string;
}

export const signJwt = (user: UserDocument): string => {
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  };
  const secret: Secret = appConfig.jwt.secret;
  const options: SignOptions = {};
  options.expiresIn = appConfig.jwt.expiry as unknown as SignOptions["expiresIn"];
  return jwt.sign(payload, secret, options);
};

export const verifyJwt = (token: string): JwtPayload => {
  const secret: Secret = appConfig.jwt.secret;
  return jwt.verify(token, secret) as JwtPayload;
};


