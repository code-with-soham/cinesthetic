import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const configured = process.argv.includes("--configured");
const port = process.env.PORT || "5000";
const local = { NODE_ENV: "development", USE_LOCAL_DB: "true", REDIS_URL: "", AUTO_SEED: "true", HOST: "127.0.0.1" };
const children = [];
function run(folder, args, env) {
  const child = spawn(process.execPath, args, {
    cwd: fileURLToPath(new URL(folder + "/", import.meta.url)),
    env: { ...process.env, ...env },
    stdio: ["inherit", "inherit", "inherit", "ipc"],
  });
  children.push(child);
  child.on("exit", code => {
    if (code) process.exitCode = code;
    stop();
  });
  return child;
}
function stop() {
  for (const child of children) if (child.exitCode === null && !child.killed) child.kill();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
const backend = run("backend", ["src/server.js"], { ...(configured ? {} : local), PORT: port });
backend.once("message", () => run("frontend", ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--strictPort"], {
  VITE_API_BASE_URL: "", VITE_PROXY_TARGET: "http://127.0.0.1:" + port,
}));
