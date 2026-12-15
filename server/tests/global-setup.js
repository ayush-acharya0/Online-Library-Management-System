import { execFileSync } from "node:child_process";
import dotenv from "dotenv";

dotenv.config({ path: ".env.test" });

export default function setup() {
  if (!process.env.DATABASE_URL) {
    throw new Error("TEST DATABASE_URL is not configured.");
  }

  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    stdio: "inherit",
    env: { ...process.env, NODE_ENV: "test" },
  });
}
