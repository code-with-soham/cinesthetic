import dotenv from "dotenv";
import { readFileSync, watchFile } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, "../..");
const rootDir = path.resolve(backendDir, "..");

const reloadableKeys = ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET",
  "OTP_FROM", "RESEND_API_KEY", "BREVO_API_KEY", "SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "SMTP_FROM", "GOOGLE_CLIENT_ID"]
  .filter(key => process.env[key] === undefined);

// Load backend/.env first, then workspace root .env if present (without overriding explicit env vars)
dotenv.config({ path: path.join(backendDir, ".env") });
dotenv.config({ path: path.join(rootDir, ".env") });
// Only the local development launcher reloads test credentials on save.
if (process.env.USE_LOCAL_DB === "true" && process.env.NODE_ENV === "development") {
  const file = path.join(backendDir, ".env");
  watchFile(file, { interval: 1000, persistent: false }, () => {
    try {
      const values = dotenv.parse(readFileSync(file));
      for (const key of reloadableKeys) process.env[key] = values[key] || "";
    } catch {
      console.warn("Could not reload backend/.env");
    }
  });
}
