import NextAuth from "next-auth";
import { authConfig } from "./auth.config";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import { z } from "zod";
import { logger } from "@/lib/logger";

export const { auth, handlers, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsedCredentials = z
          .object({
            email: z.string().email(),
            password: z.string().min(6),
          })
          .safeParse(credentials);

        if (!parsedCredentials.success) {
          logger.warn("Credentials validation failed during login attempt");
          return null;
        }

        const { email, password } = parsedCredentials.data;

        await connectToDatabase();
        const user = await User.findOne({ email });
        if (!user) {
          logger.warn(`Auth failure: User not found for email ${email}`);
          return null;
        }

        if (!user.password) {
          logger.warn(`Auth failure: Password field missing for user ${email}`);
          return null;
        }

        const passwordsMatch = await bcrypt.compare(password, user.password);
        if (!passwordsMatch) {
          logger.warn(`Auth failure: Password mismatch for user ${email}`);
          return null;
        }

        logger.info(`User successfully authorized: ${user.email}`);
        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          image: user.avatar || "",
        };
      },
    }),
  ],
  secret: process.env.AUTH_SECRET,
});

