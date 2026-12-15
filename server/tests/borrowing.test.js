import { describe, expect, it } from "vitest";
import {
  approveRequest,
  createBook,
  createBorrowRequest,
  createLibrarianAgent,
  createStudentAgent,
  prisma,
} from "./helpers.js";

describe("Borrowing requests", () => {
  it("creates a pending request when copies are available", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const book = await createBook(librarianAgent, { quantity: 1 });

    const response = await createBorrowRequest(studentAgent, book.id);
    expect(response.status).toBe(201);
    expect(response.body.data.status).toBe("PENDING");
    expect(response.body.data.reservedCopy).toBeNull();

    const list = await studentAgent.get("/api/borrow-requests");
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.meta.total).toBe(1);
  });

  it("prevents duplicate open requests for the same book", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const book = await createBook(librarianAgent);

    expect((await createBorrowRequest(studentAgent, book.id)).status).toBe(201);
    const duplicate = await createBorrowRequest(studentAgent, book.id);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("OPEN_REQUEST_EXISTS");
  });

  it("prevents requests when no copy is available", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: firstStudent } = await createStudentAgent();
    const { agent: secondStudent } = await createStudentAgent();
    const book = await createBook(librarianAgent, { quantity: 1 });

    const first = await createBorrowRequest(firstStudent, book.id);
    expect(first.status).toBe(201);
    const approval = await approveRequest(librarianAgent, first.body.data.id);
    expect(approval.status).toBe(200);

    const second = await createBorrowRequest(secondStudent, book.id);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe("NO_COPIES_AVAILABLE");
  });

  it("approves a pending request and reserves one copy", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const book = await createBook(librarianAgent, { quantity: 2 });
    const request = await createBorrowRequest(studentAgent, book.id);

    const approval = await approveRequest(librarianAgent, request.body.data.id);
    expect(approval.status).toBe(200);
    expect(approval.body.data.status).toBe("APPROVED");
    expect(approval.body.data.reservedCopy.copyNumber).toBe(1);

    const copies = await prisma.bookCopy.findMany({
      where: { bookId: book.id },
      orderBy: { copyNumber: "asc" },
    });
    expect(copies.map((copy) => copy.status)).toEqual(["RESERVED", "AVAILABLE"]);

    const secondApproval = await approveRequest(librarianAgent, request.body.data.id);
    expect(secondApproval.status).toBe(409);
  });

  it("allows a student to cancel only their own pending request", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const { agent: otherStudent } = await createStudentAgent();
    const book = await createBook(librarianAgent);

    const request = await createBorrowRequest(studentAgent, book.id);
    const otherCancel = await otherStudent.patch(
      `/api/borrow-requests/${request.body.data.id}/cancel`,
    );
    expect(otherCancel.status).toBe(404);

    const cancel = await studentAgent.patch(
      `/api/borrow-requests/${request.body.data.id}/cancel`,
    );
    expect(cancel.status).toBe(200);
    expect(cancel.body.data.status).toBe("CANCELLED");

    const again = await studentAgent.patch(
      `/api/borrow-requests/${request.body.data.id}/cancel`,
    );
    expect(again.status).toBe(409);

    const reRequest = await createBorrowRequest(studentAgent, book.id);
    expect(reRequest.status).toBe(201);
  });

  it("does not allow cancelling an approved request", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const book = await createBook(librarianAgent);
    const request = await createBorrowRequest(studentAgent, book.id);
    await approveRequest(librarianAgent, request.body.data.id);

    const cancel = await studentAgent.patch(
      `/api/borrow-requests/${request.body.data.id}/cancel`,
    );
    expect(cancel.status).toBe(409);
    expect(cancel.body.error.code).toBe("REQUEST_NOT_CANCELLABLE");
  });

  it("rejects pending requests without reserving a copy", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const book = await createBook(librarianAgent);
    const request = await createBorrowRequest(studentAgent, book.id);

    const rejection = await librarianAgent.patch(
      `/api/borrow-requests/${request.body.data.id}/reject`,
    );
    expect(rejection.status).toBe(200);
    expect(rejection.body.data.status).toBe("REJECTED");
    expect(rejection.body.data.reservedCopy).toBeNull();

    const copy = await prisma.bookCopy.findFirst({ where: { bookId: book.id } });
    expect(copy.status).toBe("AVAILABLE");
  });

  it("fails safely when two librarians approve requests for one copy concurrently", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: secondLibrarianAgent } = await createLibrarianAgent();
    const { agent: firstStudent } = await createStudentAgent();
    const { agent: secondStudent } = await createStudentAgent();
    const book = await createBook(librarianAgent, { quantity: 1 });

    const first = await createBorrowRequest(firstStudent, book.id);
    const second = await createBorrowRequest(secondStudent, book.id);
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const results = await Promise.all([
      approveRequest(librarianAgent, first.body.data.id),
      approveRequest(secondLibrarianAgent, second.body.data.id),
    ]);

    expect(results.map((result) => result.status).sort()).toEqual([200, 409]);

    const reserved = await prisma.bookCopy.count({
      where: { bookId: book.id, status: "RESERVED" },
    });
    expect(reserved).toBe(1);
  });

  it("scopes request lists by role", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: firstStudent } = await createStudentAgent();
    const { agent: secondStudent } = await createStudentAgent();
    const firstBook = await createBook(librarianAgent);
    const secondBook = await createBook(librarianAgent);

    await createBorrowRequest(firstStudent, firstBook.id);
    await createBorrowRequest(secondStudent, secondBook.id);

    const studentList = await firstStudent.get("/api/borrow-requests");
    expect(studentList.body.data).toHaveLength(1);
    expect(studentList.body.data[0].book.id).toBe(firstBook.id);

    const librarianList = await librarianAgent.get("/api/borrow-requests");
    expect(librarianList.body.data).toHaveLength(2);

    const filtered = await librarianAgent.get("/api/borrow-requests?status=PENDING");
    expect(filtered.body.data).toHaveLength(2);
  });
});
