import "./config/env.js";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { redis, isRedisConfigured } from "./config/redis.js";
import { seedDatabaseIfEmpty } from "./seed/seedData.js";

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  await connectDatabase();

  if (isRedisConfigured()) {
    try {
      await redis.ping();
      console.log("Redis ready");
    } catch (err) {
      console.warn("Redis ping failed, continuing:", err.message);
    }
  } else {
    console.log("REDIS_URL not set; using in-memory cache fallback");
  }

  if (process.env.AUTO_SEED !== "false") {
    await seedDatabaseIfEmpty();
  }

  app.listen(PORT, () => {
    console.log(`CINESTHETIC backend server running on port ${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
