"use server";

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import UserSettings from "@/models/UserSettings";
import { logger } from "@/lib/logger";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});


export async function register(prevState: unknown, formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const result = registerSchema.safeParse({ name, email, password });
  if (!result.success) {
    return { success: false, error: result.error.issues[0].message };
  }

  await connectToDatabase();

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return { success: false, error: "Email is already registered" };
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  
  // Initialize transactional operations
  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
      storageUsed: 0,
      imageCount: 0,
    });

    await newUser.save({ session });

    const newSettings = new UserSettings({
      userId: newUser._id,
      theme: "dark",
      galleryView: "grid",
      defaultSort: "newest",
    });

    await newSettings.save({ session });

    await session.commitTransaction();
    logger.info(`User successfully registered: ${email}`);
    return { success: true, message: "Registration successful! You can now log in." };
  } catch (error) {
    logger.error("Transaction failed during user registration, rolling back", error);
    await session.abortTransaction();
    return { success: false, error: "An unexpected error occurred during registration. Please try again." };
  } finally {
    session.endSession();
  }
}
