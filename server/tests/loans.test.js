import { describe, expect, it } from "vitest";
import {
  addDaysToDateOnly,
  formatDateOnly,
  todayDateOnly,
} from "../src/utils/dates.js";
import {
  approveRequest,
  createBook,
  createBorrowRequest,
  createLibrarianAgent,
  createStudentAgent,
  issueLoan,
  prisma,
} from "./helpers.js";

async function issueApprovedBook(librarianAgent, studentAgent, bookId, dueDate) {
  const request = await createBorrowRequest(studentAgent, bookId);
  expect(request.status).toBe(201);
  const approval = await approveRequest(librarianAgent, request.body.data.id);
  expect(approval.status).toBe(200);
  const issue = await issueLoan(librarianAgent, request.body.data.id, dueDate);
  expect(issue.status).toBe(201);
  return { request: request.body.data, approval: approval.body.data, loan: issue.body.data };
}

describe("Loans, returns, and fines", () => {
  it("issues an approved request, updates inventory, and records a return", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const book = await createBook(librarianAgent, { quantity: 1 });
    const dueDate = formatDateOnly(addDaysToDateOnly(todayDateOnly(), 14));

    const { loan } = await issueApprovedBook(
      librarianAgent,
      studentAgent,
      book.id,
      dueDate,
    );

    expect(loan.status).toBe("ACTIVE");
    expect(loan.dueDate).toBe(dueDate);
    expect(loan.fineAmount).toBe(0);
    expect(loan.fineIsEstimated).toBe(true);

    const issuedBook = await studentAgent.get(`/api/books/${book.id}`);
    expect(issuedBook.body.data.availableCopies).toBe(0);
    expect(issuedBook.body.data.borrowedCopies).toBe(1);

    const fulfilled = await librarianAgent.get(
      "/api/borrow-requests?status=FULFILLED",
    );
    expect(fulfilled.body.data).toHaveLength(1);

    const deleteActive = await librarianAgent.delete(`/api/books/${book.id}`);
    expect(deleteActive.status).toBe(409);
    expect(deleteActive.body.error.code).toBe("BOOK_HAS_ACTIVE_RECORDS");

    const returned = await librarianAgent.post(`/api/loans/${loan.id}/return`);
    expect(returned.status).toBe(200);
    expect(returned.body.data.status).toBe("RETURNED");
    expect(returned.body.data.returnDate).toBeTruthy();
    expect(returned.body.data.fine).toBeNull();

    const availableBook = await studentAgent.get(`/api/books/${book.id}`);
    expect(availableBook.body.data.availableCopies).toBe(1);
    expect(availableBook.body.data.borrowedCopies).toBe(0);

    const studentLoans = await studentAgent.get("/api/loans?status=RETURNED");
    expect(studentLoans.body.data).toHaveLength(1);
    expect(studentLoans.body.meta.total).toBe(1);

    const doubleReturn = await librarianAgent.post(`/api/loans/${loan.id}/return`);
    expect(doubleReturn.status).toBe(409);
  });

  it("does not allow students to issue or return books", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const book = await createBook(librarianAgent);
    const request = await createBorrowRequest(studentAgent, book.id);
    await approveRequest(librarianAgent, request.body.data.id);

    const issue = await issueLoan(studentAgent, request.body.data.id);
    expect(issue.status).toBe(403);

    const fakeReturn = await studentAgent.post(
      "/api/loans/00000000-0000-0000-0000-000000000000/return",
    );
    expect(fakeReturn.status).toBe(403);
  });

  it("rejects past due dates and duplicate issuance", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const book = await createBook(librarianAgent);
    const request = await createBorrowRequest(studentAgent, book.id);
    await approveRequest(librarianAgent, request.body.data.id);

    const pastDate = formatDateOnly(addDaysToDateOnly(todayDateOnly(), -1));
    const past = await issueLoan(librarianAgent, request.body.data.id, pastDate);
    expect(past.status).toBe(400);

    const validDate = formatDateOnly(addDaysToDateOnly(todayDateOnly(), 7));
    const first = await issueLoan(librarianAgent, request.body.data.id, validDate);
    expect(first.status).toBe(201);

    const second = await issueLoan(librarianAgent, request.body.data.id, validDate);
    expect(second.status).toBe(409);
  });

  it("prevents concurrent duplicate issuance", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: secondLibrarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const book = await createBook(librarianAgent);
    const request = await createBorrowRequest(studentAgent, book.id);
    await approveRequest(librarianAgent, request.body.data.id);

    const dueDate = formatDateOnly(addDaysToDateOnly(todayDateOnly(), 7));
    const results = await Promise.all([
      issueLoan(librarianAgent, request.body.data.id, dueDate),
      issueLoan(secondLibrarianAgent, request.body.data.id, dueDate),
    ]);

    expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
    expect(await prisma.loan.count()).toBe(1);
  });

  it("calculates overdue fines, shows overdue loans, and excludes returned books", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent, user: student } = await createStudentAgent();
    const book = await createBook(librarianAgent);
    const dueDate = formatDateOnly(addDaysToDateOnly(todayDateOnly(), 7));
    const { loan } = await issueApprovedBook(
      librarianAgent,
      studentAgent,
      book.id,
      dueDate,
    );

    const fourDaysAgo = addDaysToDateOnly(todayDateOnly(), -4);
    await prisma.loan.update({
      where: { id: loan.id },
      data: { dueDate: fourDaysAgo },
    });

    const overdue = await librarianAgent.get("/api/loans/overdue");
    expect(overdue.status).toBe(200);
    expect(overdue.body.data).toHaveLength(1);
    expect(overdue.body.data[0].overdueDays).toBe(4);
    expect(overdue.body.data[0].fineAmount).toBe(20);

    const studentActive = await studentAgent.get("/api/loans?status=ACTIVE");
    expect(studentActive.body.data[0].overdueDays).toBe(4);
    expect(studentActive.body.data[0].fineAmount).toBe(20);
    expect(studentActive.body.data[0].fineIsEstimated).toBe(true);

    const studentDashboard = await studentAgent.get("/api/dashboard/student");
    expect(studentDashboard.body.data.summary.overdueLoans).toBe(1);

    const librarianDashboard = await librarianAgent.get("/api/dashboard/librarian");
    expect(librarianDashboard.body.data.overdueLoans).toBe(1);
    expect(librarianDashboard.body.data.borrowedCopies).toBe(1);
    expect(librarianDashboard.body.data.availableCopies).toBe(0);

    const returned = await librarianAgent.post(`/api/loans/${loan.id}/return`);
    expect(returned.status).toBe(200);
    expect(returned.body.data.fine).toMatchObject({
      overdueDays: 4,
      ratePerDay: 5,
      amount: 20,
    });

    const storedFine = await prisma.fine.findUnique({ where: { loanId: loan.id } });
    expect(Number(storedFine.amount)).toBe(20);
    expect(storedFine.overdueDays).toBe(4);

    const overdueAfterReturn = await librarianAgent.get("/api/loans/overdue");
    expect(overdueAfterReturn.body.data).toHaveLength(0);

    const studentDetails = await librarianAgent.get(`/api/students/${student.id}`);
    expect(studentDetails.status).toBe(200);
    expect(studentDetails.body.data.stats).toMatchObject({
      activeLoans: 0,
      returnedLoans: 1,
      totalFineAmount: 20,
    });
    expect(studentDetails.body.data.recentHistory[0].fine.amount).toBe(20);
  });

  it("does not charge a fine when returned on the due date", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const book = await createBook(librarianAgent);
    const dueDate = formatDateOnly(todayDateOnly());
    const { loan } = await issueApprovedBook(
      librarianAgent,
      studentAgent,
      book.id,
      dueDate,
    );

    const returned = await librarianAgent.post(`/api/loans/${loan.id}/return`);
    expect(returned.status).toBe(200);
    expect(returned.body.data.fine).toBeNull();
    expect(returned.body.data.overdueDays).toBe(0);
  });

  it("enforces the configured active loan limit", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const dueDate = formatDateOnly(addDaysToDateOnly(todayDateOnly(), 7));

    for (let index = 0; index < 3; index += 1) {
      const book = await createBook(librarianAgent);
      await issueApprovedBook(librarianAgent, studentAgent, book.id, dueDate);
    }

    const fourthBook = await createBook(librarianAgent);
    const response = await createBorrowRequest(studentAgent, fourthBook.id);
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("BORROW_LIMIT_REACHED");
  });

  it("updates dashboard counts using real data", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const book = await createBook(librarianAgent, { quantity: 2 });
    const request = await createBorrowRequest(studentAgent, book.id);

    const before = await librarianAgent.get("/api/dashboard/librarian");
    expect(before.body.data).toMatchObject({
      totalBooks: 1,
      totalCopies: 2,
      availableCopies: 2,
      borrowedCopies: 0,
      pendingRequests: 1,
      overdueLoans: 0,
    });

    await approveRequest(librarianAgent, request.body.data.id);
    const afterApproval = await librarianAgent.get("/api/dashboard/librarian");
    expect(afterApproval.body.data).toMatchObject({
      availableCopies: 1,
      reservedCopies: 1,
      pendingRequests: 0,
    });

    const studentDashboard = await studentAgent.get("/api/dashboard/student");
    expect(studentDashboard.body.data.summary).toMatchObject({
      activeLoans: 0,
      pendingRequests: 0,
      overdueLoans: 0,
    });
  });
});
