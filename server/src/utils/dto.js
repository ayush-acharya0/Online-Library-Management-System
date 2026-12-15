import { calculateOverdueFine, formatDateOnly } from "./dates.js";

export function toUserDto(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt?.toISOString?.() ?? user.createdAt,
  };
}

export function toUserSummaryDto(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

export function toBookSummaryDto(book) {
  if (!book) return null;
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    isbn: book.isbn,
    publisher: book.publisher,
    category: book.category,
  };
}

export function toBookDto(book, counts = {}) {
  return {
    ...toBookSummaryDto(book),
    quantity: book.quantity,
    availableCopies: counts.AVAILABLE ?? 0,
    reservedCopies: counts.RESERVED ?? 0,
    borrowedCopies: counts.ON_LOAN ?? 0,
    archivedAt: book.archivedAt?.toISOString?.() ?? null,
    createdAt: book.createdAt?.toISOString?.(),
    updatedAt: book.updatedAt?.toISOString?.(),
  };
}

export function toRequestDto(request) {
  return {
    id: request.id,
    status: request.status,
    requestDate: request.requestDate?.toISOString?.(),
    decidedAt: request.decidedAt?.toISOString?.() ?? null,
    book: toBookSummaryDto(request.book),
    student: toUserSummaryDto(request.student),
    reservedCopy: request.reservedCopy
      ? {
          id: request.reservedCopy.id,
          copyNumber: request.reservedCopy.copyNumber,
          status: request.reservedCopy.status,
        }
      : null,
    decidedBy: request.decidedBy
      ? { id: request.decidedBy.id, name: request.decidedBy.name }
      : null,
    createdAt: request.createdAt?.toISOString?.(),
    updatedAt: request.updatedAt?.toISOString?.(),
  };
}

export function toLoanDto(loan, referenceDate = new Date()) {
  const estimated =
    loan.status === "ACTIVE"
      ? calculateOverdueFine(loan.dueDate, referenceDate)
      : {
          overdueDays: loan.fine?.overdueDays ?? 0,
          amount: loan.fine ? Number(loan.fine.amount) : 0,
        };

  return {
    id: loan.id,
    status: loan.status,
    issueDate: loan.issueDate?.toISOString?.(),
    dueDate: formatDateOnly(loan.dueDate),
    returnDate: loan.returnDate?.toISOString?.() ?? null,
    student: loan.student ? toUserSummaryDto(loan.student) : null,
    book: loan.copy?.book ? toBookSummaryDto(loan.copy.book) : null,
    copy: loan.copy
      ? {
          id: loan.copy.id,
          copyNumber: loan.copy.copyNumber,
          status: loan.copy.status,
        }
      : null,
    overdueDays: estimated.overdueDays,
    fineAmount: estimated.amount,
    fineIsEstimated: loan.status === "ACTIVE",
    fine: loan.fine
      ? {
          id: loan.fine.id,
          overdueDays: loan.fine.overdueDays,
          ratePerDay: Number(loan.fine.ratePerDay),
          amount: Number(loan.fine.amount),
          createdAt: loan.fine.createdAt?.toISOString?.(),
        }
      : null,
    issuedBy: loan.issuedBy ? { id: loan.issuedBy.id, name: loan.issuedBy.name } : null,
    returnedBy: loan.returnedBy
      ? { id: loan.returnedBy.id, name: loan.returnedBy.name }
      : null,
    createdAt: loan.createdAt?.toISOString?.(),
    updatedAt: loan.updatedAt?.toISOString?.(),
  };
}
