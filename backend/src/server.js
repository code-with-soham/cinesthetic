import "./config/env.js";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { redis, isRedisConfigured, useLocalCache } from "./config/redis.js";
import { ensureAdmin } from "./modules/auth/auth.service.js";
import { seedDatabaseIfEmpty } from "./seed/seedData.js";

const PORT = Number(process.env.PORT || 5000);

import { startGroupMaintenance } from './modules/group/maintenance.js';

async function startServer() {
  await connectDatabase();

  if (isRedisConfigured()) {
    try {
      await redis.ping();
      console.log("Redis ready");
    } catch (err) {
      console.warn("Redis unavailable, using local cache:", err.message);
      useLocalCache();
    }
  } else {
    console.log("REDIS_URL not set; using in-memory cache fallback");
  }

  if (process.env.AUTO_SEED === "true" && process.env.NODE_ENV !== "production") {
    await seedDatabaseIfEmpty();
  }

  await ensureAdmin();
  startGroupMaintenance();
  app.listen(PORT, process.env.HOST, () => {
    process.send?.("ready");
    console.log(`CINESTHETIC backend server running on port ${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
