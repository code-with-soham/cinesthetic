import "./env.js";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";

let memoryServerInstance = null;

export async function connectDatabase() {
  let mongoUri = process.env.MONGO_URI?.trim();

  const local = process.env.USE_LOCAL_DB === "true";
  if (local || process.env.USE_IN_MEMORY_DB === "true") {
    const { MongoMemoryReplSet } = await import("mongodb-memory-server");
    const dbPath = fileURLToPath(new URL("../../.local-db/", import.meta.url));
    if (local) await mkdir(dbPath, { recursive: true });
    memoryServerInstance = await MongoMemoryReplSet.create({
      replSet: { count: 1 },
      instanceOpts: local ? [{ dbPath, port: 27173 }] : [],
    });
    mongoUri = memoryServerInstance.getUri(process.env.LOCAL_DB_NAME || "cinestore_india");
    console.log(local ? "Using persistent local MongoDB" : "Using temporary MongoDB");
  }

  if (!mongoUri) {
    throw new Error("MONGO_URI is not defined");
  }

  await mongoose.connect(mongoUri);
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== "isdbgrid") throw new Error("Bookings require a MongoDB replica set. Use Atlas or npm run dev from the project root.");
  console.log("MongoDB connected");
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}
