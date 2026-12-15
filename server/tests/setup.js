import { beforeEach } from "vitest";
import { prisma } from "../src/lib/prisma.js";

beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "fines", "loans", "borrow_requests", "book_copies", "books", "users" CASCADE',
  );
});
