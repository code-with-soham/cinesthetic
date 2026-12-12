import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, "../..");
const rootDir = path.resolve(backendDir, "..");

// Load backend/.env first, then workspace root .env if present (without overriding explicit env vars)
dotenv.config({ path: path.join(backendDir, ".env") });
dotenv.config({ path: path.join(rootDir, ".env") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });
