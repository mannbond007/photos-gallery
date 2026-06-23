import mongoose from "mongoose";
import { env } from "./env";
import { logger } from "./logger";

declare global {
  // eslint-disable-next-line no-var
  var mongoose: {
    conn: typeof import("mongoose") | null;
    promise: Promise<typeof import("mongoose")> | null;
  } | undefined;
}

const MONGODB_URI = env.MONGODB_URI;

let cached = globalThis.mongoose || { conn: null, promise: null };

if (!globalThis.mongoose) {
  globalThis.mongoose = cached;
}

export async function connectToDatabase() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!MONGODB_URI) {
    throw new Error("Please define the MONGODB_URI environment variable inside .env.local");
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    logger.info("Initializing new MongoDB database connection pool");
    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongooseInstance) => {
      logger.info("MongoDB database connected successfully");
      return mongooseInstance;
    }).catch((error) => {
      logger.error("Failed to connect to MongoDB", error);
      cached.promise = null;
      throw error;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}
