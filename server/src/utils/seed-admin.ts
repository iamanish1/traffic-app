import mongoose from "mongoose";

import { appConfig } from "../config/env";
import { logger } from "../config/logger";
import { UserModel } from "../models/user.model";
import { hashPassword } from "./password";

const seed = async () => {
  try {
    await mongoose.connect(appConfig.mongoUri);
    const existingAdmin = await UserModel.findOne({ role: "admin" });
    if (existingAdmin) {
      logger.info("Admin account already exists, skipping seed.");
      return;
    }

    const password = process.env.ADMIN_PASSWORD ?? "admin1234";
    await UserModel.create({
      name: "System Admin",
      email: process.env.ADMIN_EMAIL ?? "admin@intelliflow.ai",
      role: "admin",
      passwordHash: await hashPassword(password),
    });
    logger.info("Admin user seeded successfully.");
  } catch (error) {
    logger.error("Failed to seed admin user", { error });
  } finally {
    await mongoose.disconnect();
  }
};

void seed();


