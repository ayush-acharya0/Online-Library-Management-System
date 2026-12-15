import { Prisma } from "@prisma/client";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import { ApiError } from "../../utils/api-error.js";
import {
  calculateOverdueFine,
  daysBetweenDateOnly,
  defaultDueDate,
  formatDateOnly,
  parseDateOnly,
  todayDateOnly,
} from "../../utils/dates.js";
import { toLoanDto } from "../../utils/dto.js";
import { paginationMeta } from "../../utils/schemas.js";

const loanInclude = {
  student: { select: { id: true, name: true, email: true } },
  copy: { include: { book: true } },
  fine: true,
  issuedBy: { select: { id: true, name: true } },
  returnedBy: { select: { id: true, name: true } },
};

export async function listLoans(user, query) {
  const where = {};

  if (user.role === "STUDENT") {
    where.studentId = user.id;
  } else if (query.studentId) {
    where.studentId = query.studentId;
  }

  if (query.status) where.status = query.status;

  const [loans, total] = await Promise.all([
    prisma.loan.findMany({
      where,
      include: loanInclude,
      orderBy: { issueDate: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.loan.count({ where }),
  ]);

  return {
    data: loans.map((loan) => toLoanDto(loan)),
    meta: paginationMeta(query.page, query.limit, total),
  };
}

export async function listOverdueLoans(query) {
  const today = todayDateOnly();
  const where = {
    status: "ACTIVE",
    dueDate: { lt: today },
  };

  const [loans, total] = await Promise.all([
    prisma.loan.findMany({
      where,
      include: loanInclude,
      orderBy: { dueDate: "asc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.loan.count({ where }),
  ]);

  return {
    data: loans.map((loan) => toLoanDto(loan)),
    meta: paginationMeta(query.page, query.limit, total),
  };
}

export async function issueLoan(librarianId, { requestId, dueDate }) {
  let dueDateOnly;
  if (dueDate) {
    dueDateOnly = parseDateOnly(dueDate);
    if (daysBetweenDateOnly(todayDateOnly(), dueDateOnly) < 0) {
      throw ApiError.badRequest("Due date cannot be in the past.");
    }
  } else {
    dueDateOnly = defaultDueDate();
  }

  const loan = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "borrow_requests" WHERE "id" = CAST(${requestId} AS uuid) FOR UPDATE`;

    const request = await tx.borrowRequest.findUnique({
      where: { id: requestId },
      include: { book: true, reservedCopy: true },
    });
    if (!request) {
      throw ApiError.notFound("Borrowing request not found.");
    }
    if (request.status !== "APPROVED" || !request.reservedCopyId) {
      throw ApiError.conflict(
        "REQUEST_NOT_APPROVED",
        "Only approved requests with an available copy can be issued.",
      );
    }
    if (request.book.archivedAt) {
      throw ApiError.conflict("BOOK_ARCHIVED", "This book is no longer available.");
    }
    if (
      !request.reservedCopy ||
      request.reservedCopy.status !== "RESERVED" ||
      request.reservedCopy.archivedAt
    ) {
      throw ApiError.conflict(
        "COPY_NOT_RESERVED",
        "The reserved copy is no longer available. Please review the request.",
      );
    }

    const activeLoans = await tx.loan.count({
      where: { studentId: request.studentId, status: "ACTIVE" },
    });
    if (activeLoans >= env.MAX_ACTIVE_LOANS) {
      throw ApiError.conflict(
        "BORROW_LIMIT_REACHED",
        `This student already has the maximum of ${env.MAX_ACTIVE_LOANS} active loans.`,
      );
    }

    const claimed = await tx.bookCopy.updateMany({
      where: {
        id: request.reservedCopyId,
        status: "RESERVED",
        archivedAt: null,
      },
      data: { status: "ON_LOAN" },
    });
    if (claimed.count !== 1) {
      throw ApiError.conflict(
        "INVENTORY_CHANGED",
        "The reserved copy changed while issuing. Please refresh and try again.",
      );
    }

    let created;
    try {
      created = await tx.loan.create({
        data: {
          requestId,
          studentId: request.studentId,
          copyId: request.reservedCopyId,
          issuedById: librarianId,
          issueDate: new Date(),
          dueDate: dueDateOnly,
          status: "ACTIVE",
        },
        include: loanInclude,
      });
    } catch (error) {
      if (error?.code === "P2002") {
        throw ApiError.conflict(
          "BOOK_ALREADY_ISSUED",
          "This request has already been issued.",
        );
      }
      throw error;
    }

    const fulfilled = await tx.borrowRequest.updateMany({
      where: { id: requestId, status: "APPROVED" },
      data: { status: "FULFILLED" },
    });
    if (fulfilled.count !== 1) {
      throw ApiError.conflict(
        "REQUEST_STATUS_CHANGED",
        "The request status changed before issuance completed.",
      );
    }

    return created;
  });

  return toLoanDto(loan);
}

export async function returnLoan(loanId, librarianId) {
  const returned = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "loans" WHERE "id" = CAST(${loanId} AS uuid) FOR UPDATE`;

    const loan = await tx.loan.findUnique({
      where: { id: loanId },
      include: loanInclude,
    });
    if (!loan) {
      throw ApiError.notFound("Loan not found.");
    }
    if (loan.status !== "ACTIVE") {
      throw ApiError.conflict(
        "LOAN_NOT_ACTIVE",
        "Only an active loan can be returned.",
      );
    }

    const returnDate = new Date();
    const updated = await tx.loan.updateMany({
      where: { id: loanId, status: "ACTIVE" },
      data: {
        status: "RETURNED",
        returnDate,
        returnedById: librarianId,
      },
    });
    if (updated.count !== 1) {
      throw ApiError.conflict(
        "LOAN_STATUS_CHANGED",
        "This loan was already processed. Please refresh.",
      );
    }

    const released = await tx.bookCopy.updateMany({
      where: { id: loan.copyId, status: "ON_LOAN" },
      data: { status: "AVAILABLE" },
    });
    if (released.count !== 1) {
      throw ApiError.conflict(
        "COPY_STATE_INVALID",
        "The book copy is not currently on loan.",
      );
    }

    const { overdueDays, ratePerDay, amount } = calculateOverdueFine(
      loan.dueDate,
      returnDate,
    );

    if (overdueDays > 0) {
      await tx.fine.create({
        data: {
          loanId,
          overdueDays,
          ratePerDay: new Prisma.Decimal(ratePerDay).toFixed(2),
          amount: new Prisma.Decimal(amount).toFixed(2),
        },
      });
    }

    return tx.loan.findUnique({
      where: { id: loanId },
      include: loanInclude,
    });
  });

  return toLoanDto(returned);
}

export function dueDateLabel(dueDate) {
  return formatDateOnly(dueDate);
}
