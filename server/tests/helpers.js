import { randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import request from "supertest";
import app from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

const TEST_PASSWORD = "Password123!";
let sequence = 0;

function nextSequence() {
  sequence += 1;
  return sequence;
}

export function uniqueEmail(prefix = "user") {
  return `${prefix}-${nextSequence()}-${randomUUID().slice(0, 8)}@test.local`;
}

export async function createUser({ role = "STUDENT", name, email, password = TEST_PASSWORD } = {}) {
  const resolvedEmail = email ?? uniqueEmail(role.toLowerCase());
  const user = await prisma.user.create({
    data: {
      name: name ?? (role === "LIBRARIAN" ? "Test Librarian" : "Test Student"),
      email: resolvedEmail,
      passwordHash: await bcrypt.hash(password, 4),
      role,
    },
  });
  return { ...user, password };
}

export async function login(email, password, agent = request.agent(app)) {
  const response = await agent
    .post("/api/auth/login")
    .send({ email, password });
  if (response.status !== 200) {
    throw new Error(`Login failed for ${email}: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return agent;
}

export async function createStudentAgent(overrides = {}) {
  const user = await createUser({ role: "STUDENT", ...overrides });
  const agent = await login(user.email, user.password);
  return { user, agent };
}

export async function createLibrarianAgent(overrides = {}) {
  const user = await createUser({ role: "LIBRARIAN", ...overrides });
  const agent = await login(user.email, user.password);
  return { user, agent };
}

let isbnCounter = 0;
export async function createBook(agent, overrides = {}) {
  isbnCounter += 1;
  const payload = {
    title: `Test Book ${isbnCounter}`,
    author: "Test Author",
    isbn: `97800000${String(isbnCounter).padStart(5, "0")}`,
    publisher: "Test Publisher",
    category: "Testing",
    quantity: 1,
    ...overrides,
  };
  const response = await agent.post("/api/books").send(payload);
  if (response.status !== 201) {
    throw new Error(`Book creation failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.data;
}

export async function createBorrowRequest(agent, bookId) {
  const response = await agent.post("/api/borrow-requests").send({ bookId });
  return response;
}

export async function approveRequest(agent, requestId) {
  return agent.patch(`/api/borrow-requests/${requestId}/approve`);
}

export async function issueLoan(agent, requestId, dueDate) {
  return agent
    .post("/api/loans/issue")
    .send({ requestId, ...(dueDate ? { dueDate } : {}) });
}

export async function registerStudent(overrides = {}) {
  const email = overrides.email ?? uniqueEmail("registered");
  const response = await request(app).post("/api/auth/register").send({
    name: "Registered Student",
    email,
    password: TEST_PASSWORD,
    ...overrides,
  });
  return { response, email, password: overrides.password ?? TEST_PASSWORD };
}

export { app, prisma, TEST_PASSWORD };
