import "./env.js";
import mongoose from "mongoose";

let memoryServerInstance = null;

export async function connectDatabase() {
  let mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri && process.env.USE_IN_MEMORY_DB === "true") {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    memoryServerInstance = await MongoMemoryServer.create();
    mongoUri = memoryServerInstance.getUri();
    console.log("Started in-memory MongoDB for local verification");
  }

  if (!mongoUri) {
    throw new Error("MONGO_URI is not defined");
  }

  await mongoose.connect(mongoUri);
  console.log("MongoDB connected");
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}
