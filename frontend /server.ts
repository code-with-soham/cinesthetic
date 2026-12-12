import "dotenv/config";
import { createApp } from "./server/app";

async function startServer() {
  const app = await createApp();
  const parsedPort = Number(process.env.PORT);
  const PORT = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 3000;

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CINESTHETIC server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start CINESTHETIC server:", err instanceof Error ? err.message : err);
  process.exit(1);
});
