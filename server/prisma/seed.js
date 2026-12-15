import dotenv from "dotenv";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

dotenv.config();

if (process.env.NODE_ENV === "production" && process.env.ALLOW_SEED_IN_PRODUCTION !== "true") {
  console.error("Refusing to seed a production database.");
  process.exit(1);
}

const prisma = new PrismaClient();

const sampleBooks = [
  {
    title: "Clean Code",
    author: "Robert C. Martin",
    isbn: "9780132350884",
    publisher: "Prentice Hall",
    category: "Computer Science",
    quantity: 3,
  },
  {
    title: "The Pragmatic Programmer",
    author: "Andrew Hunt & David Thomas",
    isbn: "9780135957059",
    publisher: "Addison-Wesley",
    category: "Computer Science",
    quantity: 2,
  },
  {
    title: "To Kill a Mockingbird",
    author: "Harper Lee",
    isbn: "9780061120084",
    publisher: "Harper Perennial",
    category: "Fiction",
    quantity: 2,
  },
  {
    title: "Sapiens",
    author: "Yuval Noah Harari",
    isbn: "9780062316097",
    publisher: "Harper",
    category: "History",
    quantity: 1,
  },
  {
    title: "The Great Gatsby",
    author: "F. Scott Fitzgerald",
    isbn: "9780743273565",
    publisher: "Scribner",
    category: "Fiction",
    quantity: 2,
  },
  {
    title: "A Brief History of Time",
    author: "Stephen Hawking",
    isbn: "9780553380163",
    publisher: "Bantam",
    category: "Science",
    quantity: 1,
  },
  {
    title: "The Alchemist",
    author: "Paulo Coelho",
    isbn: "9780062315007",
    publisher: "HarperOne",
    category: "Fiction",
    quantity: 2,
  },
  {
    title: "Introduction to Algorithms",
    author: "Thomas H. Cormen",
    isbn: "9780262046305",
    publisher: "MIT Press",
    category: "Computer Science",
    quantity: 1,
  },
];

async function seedBooks() {
  let created = 0;
  for (const book of sampleBooks) {
    const existing = await prisma.book.findUnique({ where: { isbn: book.isbn } });
    if (existing) continue;

    await prisma.$transaction(async (tx) => {
      const createdBook = await tx.book.create({
        data: {
          title: book.title,
          author: book.author,
          isbn: book.isbn,
          publisher: book.publisher,
          category: book.category,
          quantity: book.quantity,
        },
      });
      await tx.bookCopy.createMany({
        data: Array.from({ length: book.quantity }, (_, index) => ({
          bookId: createdBook.id,
          copyNumber: index + 1,
        })),
      });
    });
    created += 1;
  }
  console.log(`Sample books created: ${created}.`);
}

async function seedAccount({ role, name, email, password }) {
  if (!name || !email || !password) return;
  if (password.length < 8) {
    console.warn(`Skipped ${email}: seed password must be at least 8 characters.`);
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Account already exists for ${email}; skipped.`);
    return;
  }

  await prisma.user.create({
    data: {
      name,
      email: email.toLowerCase(),
      passwordHash: await bcrypt.hash(password, 12),
      role,
    },
  });
  console.log(`Created ${role.toLowerCase()} account for ${email}.`);
}

async function main() {
  await seedBooks();

  await seedAccount({
    role: "LIBRARIAN",
    name: process.env.SEED_LIBRARIAN_NAME,
    email: process.env.SEED_LIBRARIAN_EMAIL,
    password: process.env.SEED_LIBRARIAN_PASSWORD,
  });

  await seedAccount({
    role: "STUDENT",
    name: process.env.SEED_STUDENT_NAME,
    email: process.env.SEED_STUDENT_EMAIL,
    password: process.env.SEED_STUDENT_PASSWORD,
  });
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
