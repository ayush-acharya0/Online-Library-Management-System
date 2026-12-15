import { describe, expect, it } from "vitest";
import {
  approveRequest,
  createBook,
  createBorrowRequest,
  createLibrarianAgent,
  createStudentAgent,
  prisma,
} from "./helpers.js";

describe("Books", () => {
  it("lets a librarian create a book and its physical copies", async () => {
    const { agent } = await createLibrarianAgent();
    const book = await createBook(agent, { title: "Domain-Driven Design", quantity: 3 });

    expect(book).toMatchObject({
      title: "Domain-Driven Design",
      quantity: 3,
      availableCopies: 3,
      borrowedCopies: 0,
    });

    const copies = await prisma.bookCopy.findMany({ where: { bookId: book.id } });
    expect(copies).toHaveLength(3);
    expect(copies.every((copy) => copy.status === "AVAILABLE")).toBe(true);
  });

  it("prevents students from modifying books", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();
    const book = await createBook(librarianAgent);

    const createResponse = await studentAgent.post("/api/books").send({
      title: "Forbidden",
      author: "No",
      isbn: "999",
      publisher: "No",
      category: "No",
      quantity: 1,
    });
    expect(createResponse.status).toBe(403);

    const updateResponse = await studentAgent
      .put(`/api/books/${book.id}`)
      .send({ title: "Changed" });
    expect(updateResponse.status).toBe(403);

    const deleteResponse = await studentAgent.delete(`/api/books/${book.id}`);
    expect(deleteResponse.status).toBe(403);
  });

  it("validates and enforces unique ISBNs", async () => {
    const { agent } = await createLibrarianAgent();
    const book = await createBook(agent, { isbn: "9781111111111" });

    const duplicate = await agent.post("/api/books").send({
      title: "Duplicate ISBN",
      author: "Author",
      isbn: "9781111111111",
      publisher: "Publisher",
      category: "Testing",
      quantity: 1,
    });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("ISBN_ALREADY_EXISTS");

    const invalid = await agent.post("/api/books").send({
      title: "",
      author: "",
      isbn: "",
      publisher: "",
      category: "",
      quantity: 0,
    });
    expect(invalid.status).toBe(400);

    const secondBook = await createBook(agent);
    const update = await agent
      .put(`/api/books/${secondBook.id}`)
      .send({ isbn: book.isbn });
    expect(update.status).toBe(409);
  });

  it("updates details and increases quantity by adding copies", async () => {
    const { agent } = await createLibrarianAgent();
    const book = await createBook(agent, { quantity: 1 });

    const response = await agent.put(`/api/books/${book.id}`).send({
      title: "Updated Title",
      category: "Updated Category",
      quantity: 3,
    });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      title: "Updated Title",
      category: "Updated Category",
      quantity: 3,
      availableCopies: 3,
    });

    const copyNumbers = await prisma.bookCopy.findMany({
      where: { bookId: book.id },
      orderBy: { copyNumber: "asc" },
      select: { copyNumber: true },
    });
    expect(copyNumbers.map((copy) => copy.copyNumber)).toEqual([1, 2, 3]);
  });

  it("does not reduce quantity below reserved copies", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: firstStudent } = await createStudentAgent();
    const { agent: secondStudent } = await createStudentAgent();

    const book = await createBook(librarianAgent, { quantity: 2 });
    const requestOne = await createBorrowRequest(firstStudent, book.id);
    const requestTwo = await createBorrowRequest(secondStudent, book.id);
    expect(requestOne.status).toBe(201);
    expect(requestTwo.status).toBe(201);

    expect((await approveRequest(librarianAgent, requestOne.body.data.id)).status).toBe(200);
    expect((await approveRequest(librarianAgent, requestTwo.body.data.id)).status).toBe(200);

    const response = await librarianAgent
      .put(`/api/books/${book.id}`)
      .send({ quantity: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("QUANTITY_BELOW_ACTIVE_COPIES");
  });

  it("searches, filters, and reports availability", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();

    const fictionBook = await createBook(librarianAgent, {
      title: "Unique Searchable Title",
      author: "Alice Author",
      isbn: "9781234567890",
      category: "Fiction",
      quantity: 1,
    });
    await createBook(librarianAgent, {
      title: "Another Book",
      author: "Bob Writer",
      category: "Science",
      quantity: 1,
    });

    const byTitle = await studentAgent.get("/api/books?search=Unique%20Searchable");
    expect(byTitle.status).toBe(200);
    expect(byTitle.body.data).toHaveLength(1);
    expect(byTitle.body.data[0].id).toBe(fictionBook.id);

    const byAuthor = await studentAgent.get("/api/books?search=Bob%20Writer");
    expect(byAuthor.body.data).toHaveLength(1);

    const byIsbn = await studentAgent.get("/api/books?search=9781234567890");
    expect(byIsbn.body.data).toHaveLength(1);
    expect(byIsbn.body.data[0].id).toBe(fictionBook.id);

    const byCategory = await studentAgent.get("/api/books?category=Fiction");
    expect(byCategory.body.data).toHaveLength(1);

    const categories = await studentAgent.get("/api/books/categories");
    expect(categories.body.data).toEqual(expect.arrayContaining(["Fiction", "Science"]));

    const request = await createBorrowRequest(studentAgent, fictionBook.id);
    await approveRequest(librarianAgent, request.body.data.id);

    const unavailable = await studentAgent.get("/api/books?availability=unavailable");
    expect(unavailable.body.data.map((book) => book.id)).toContain(fictionBook.id);

    const detail = await studentAgent.get(`/api/books/${fictionBook.id}`);
    expect(detail.body.data.availableCopies).toBe(0);
    expect(detail.body.data.reservedCopies).toBe(1);
  });

  it("hard-deletes books with no history and archives books with history", async () => {
    const { agent: librarianAgent } = await createLibrarianAgent();
    const { agent: studentAgent } = await createStudentAgent();

    const unusedBook = await createBook(librarianAgent);
    const deleteUnused = await librarianAgent.delete(`/api/books/${unusedBook.id}`);
    expect(deleteUnused.status).toBe(200);
    expect(deleteUnused.body.data).toEqual({ deleted: true, archived: false });
    expect(await prisma.book.findUnique({ where: { id: unusedBook.id } })).toBeNull();

    const usedBook = await createBook(librarianAgent);
    const request = await createBorrowRequest(studentAgent, usedBook.id);
    expect(request.status).toBe(201);
    const cancel = await studentAgent.patch(
      `/api/borrow-requests/${request.body.data.id}/cancel`,
    );
    expect(cancel.status).toBe(200);

    const deleteUsed = await librarianAgent.delete(`/api/books/${usedBook.id}`);
    expect(deleteUsed.status).toBe(200);
    expect(deleteUsed.body.data).toEqual({ deleted: true, archived: true });

    const archived = await prisma.book.findUnique({ where: { id: usedBook.id } });
    expect(archived.archivedAt).not.toBeNull();

    const detail = await studentAgent.get(`/api/books/${usedBook.id}`);
    expect(detail.status).toBe(404);
  });
});
