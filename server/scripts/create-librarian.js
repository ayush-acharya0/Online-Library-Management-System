import dotenv from "dotenv";
import { z } from "zod";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

dotenv.config();

const prisma = new PrismaClient();

function parseArguments(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (!argument.startsWith("--")) continue;
    const [rawKey, inlineValue] = argument.slice(2).split("=");
    const value = inlineValue ?? argv[index + 1];
    if (!inlineValue) index += 1;
    options[rawKey] = value;
  }
  return options;
}

const args = parseArguments(process.argv.slice(2));
if (args.help) {
  console.log(`
Create a librarian account.

Required values (environment variables or flags):
  LIBRARIAN_NAME / --name
  LIBRARIAN_EMAIL / --email
  LIBRARIAN_PASSWORD / --password

Example:
  LIBRARIAN_NAME="Library Admin" \\
  LIBRARIAN_EMAIL="librarian@example.com" \\
  LIBRARIAN_PASSWORD="a-strong-password" \\
  npm run create-librarian
`);
  process.exit(0);
}

const schema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(72),
});

const input = schema.safeParse({
  name: args.name ?? process.env.LIBRARIAN_NAME,
  email: args.email ?? process.env.LIBRARIAN_EMAIL,
  password: args.password ?? process.env.LIBRARIAN_PASSWORD,
});

if (!input.success) {
  console.error("Invalid librarian details:");
  for (const issue of input.error.issues) {
    console.error(`- ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

try {
  const existing = await prisma.user.findUnique({
    where: { email: input.data.email },
  });
  if (existing) {
    console.error(
      `An account with ${input.data.email} already exists (role: ${existing.role}). No changes were made.`,
    );
    process.exitCode = 1;
  } else {
    const passwordHash = await bcrypt.hash(input.data.password, 12);
    const user = await prisma.user.create({
      data: {
        name: input.data.name,
        email: input.data.email,
        passwordHash,
        role: "LIBRARIAN",
      },
    });
    console.log(`Librarian account created for ${user.email}.`);
  }
} finally {
  await prisma.$disconnect();
}
