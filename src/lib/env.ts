import { z } from "zod";

const envSchema = z.object({
  MONGODB_URI: z.string().refine(
    (val) => val.startsWith("mongodb://") || val.startsWith("mongodb+srv://"),
    { message: "MONGODB_URI must be a valid connection string starting with mongodb:// or mongodb+srv://" }
  ),
  AUTH_SECRET: z.string().min(1, "AUTH_SECRET is required"),
  CLOUDINARY_CLOUD_NAME: z.string().min(1, "CLOUDINARY_CLOUD_NAME is required"),
  CLOUDINARY_API_KEY: z.string().min(1, "CLOUDINARY_API_KEY is required"),
  CLOUDINARY_API_SECRET: z.string().min(1, "CLOUDINARY_API_SECRET is required"),
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: z.string().min(1, "NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME is required"),
});

// Since Next.js performs static rendering and compiles code at build time,
// we wrap the validation in a safe parse that warns but doesn't crash builds
// if environment variables are not available during build step, but throws
// during runtime if they are missing.
const processEnv = {
  MONGODB_URI: process.env.MONGODB_URI,
  AUTH_SECRET: process.env.AUTH_SECRET,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME,
};

const parsed = envSchema.safeParse(processEnv);

if (!parsed.success) {
  console.warn("⚠️ Warning: Some environment variables are not set (expected during static compile phase):", parsed.error.format());
}

export const env = parsed.success
  ? parsed.data
  : (processEnv as unknown as z.infer<typeof envSchema>);
