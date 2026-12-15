import { describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import {
  app,
  createLibrarianAgent,
  createStudentAgent,
  prisma,
  registerStudent,
  uniqueEmail,
} from "./helpers.js";

describe("Authentication", () => {
  it("registers a student with a hashed password", async () => {
    const email = uniqueEmail("new-student");
    const response = await request(app).post("/api/auth/register").send({
      name: "New Student",
      email,
      password: "Password123!",
      role: "LIBRARIAN",
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user).toMatchObject({
      name: "New Student",
      email,
      role: "STUDENT",
    });
    expect(response.body.data.user.passwordHash).toBeUndefined();

    const stored = await prisma.user.findUnique({ where: { email } });
    expect(stored.role).toBe("STUDENT");
    expect(stored.passwordHash).not.toBe("Password123!");
    expect(await bcrypt.compare("Password123!", stored.passwordHash)).toBe(true);
  });

  it("prevents duplicate email registration", async () => {
    const { email, password } = await registerStudent();
    const response = await request(app).post("/api/auth/register").send({
      name: "Another Name",
      email,
      password,
    });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("EMAIL_ALREADY_REGISTERED");
  });

  it("validates registration input", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "A",
      email: "not-an-email",
      password: "short",
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details.length).toBeGreaterThan(0);
  });

  it("logs in with valid credentials and returns the current user", async () => {
    const { email, password } = await registerStudent();
    const agent = request.agent(app);

    const loginResponse = await agent.post("/api/auth/login").send({ email, password });
    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body.data.user.email).toBe(email);
    expect(loginResponse.headers["set-cookie"]?.[0]).toContain("lms_session=");

    const meResponse = await agent.get("/api/auth/me");
    expect(meResponse.status).toBe(200);
    expect(meResponse.body.data.user.email).toBe(email);
  });

  it("rejects wrong passwords and unknown emails", async () => {
    const { email } = await registerStudent();

    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "WrongPassword123!" });
    expect(wrongPassword.status).toBe(401);

    const unknownEmail = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@test.local", password: "Password123!" });
    expect(unknownEmail.status).toBe(401);
  });

  it("clears the session on logout", async () => {
    const { agent } = await createStudentAgent();

    const logout = await agent.post("/api/auth/logout");
    expect(logout.status).toBe(200);

    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(401);
  });

  it("requires authentication for protected routes", async () => {
    const response = await request(app).get("/api/books");
    expect(response.status).toBe(401);
  });

  it("enforces student and librarian roles on the backend", async () => {
    const { agent: studentAgent } = await createStudentAgent();
    const { agent: librarianAgent } = await createLibrarianAgent();

    const studentBookCreate = await studentAgent.post("/api/books").send({});
    expect(studentBookCreate.status).toBe(403);

    const studentStudents = await studentAgent.get("/api/students");
    expect(studentStudents.status).toBe(403);

    const studentLibrarianDashboard = await studentAgent.get("/api/dashboard/librarian");
    expect(studentLibrarianDashboard.status).toBe(403);

    const studentOverdue = await studentAgent.get("/api/loans/overdue");
    expect(studentOverdue.status).toBe(403);

    const librarianBorrowRequest = await librarianAgent
      .post("/api/borrow-requests")
      .send({ bookId: "00000000-0000-0000-0000-000000000000" });
    expect(librarianBorrowRequest.status).toBe(403);

    const librarianStudentDashboard = await librarianAgent.get("/api/dashboard/student");
    expect(librarianStudentDashboard.status).toBe(403);

    const librarianStudents = await librarianAgent.get("/api/students");
    expect(librarianStudents.status).toBe(200);
  });
});
