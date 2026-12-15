import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import { ApiError } from "../../utils/api-error.js";
import { toRequestDto } from "../../utils/dto.js";
import { paginationMeta } from "../../utils/schemas.js";

const requestInclude = {
  student: { select: { id: true, name: true, email: true } },
  book: true,
  reservedCopy: true,
  decidedBy: { select: { id: true, name: true } },
};

async function findRequestForStudent(client, studentId, bookId) {
  return client.borrowRequest.findFirst({
    where: {
      studentId,
      bookId,
      status: { in: ["PENDING", "APPROVED"] },
    },
    select: { id: true },
  });
}

async function assertBorrowingLimit(client, studentId) {
  const activeLoans = await client.loan.count({
    where: { studentId, status: "ACTIVE" },
  });
  if (activeLoans >= env.MAX_ACTIVE_LOANS) {
    throw ApiError.conflict(
      "BORROW_LIMIT_REACHED",
      `This student already has the maximum of ${env.MAX_ACTIVE_LOANS} active loans.`,
    );
  }
}

async function loadRequest(id) {
  return prisma.borrowRequest.findUnique({
    where: { id },
    include: requestInclude,
  });
}

export async function createBorrowRequest(studentId, { bookId }) {
  const request = await prisma.$transaction(async (tx) => {
    const book = await tx.book.findFirst({
      where: { id: bookId, archivedAt: null },
    });
    if (!book) {
      throw ApiError.notFound("Book not found.");
    }

    const availableCopies = await tx.bookCopy.count({
      where: { bookId, status: "AVAILABLE", archivedAt: null },
    });
    if (availableCopies === 0) {
      throw ApiError.conflict(
        "NO_COPIES_AVAILABLE",
        "No copies of this book are currently available.",
      );
    }

    await assertBorrowingLimit(tx, studentId);

    const existing = await findRequestForStudent(tx, studentId, bookId);
    if (existing) {
      throw ApiError.conflict(
        "OPEN_REQUEST_EXISTS",
        "You already have an open request for this book.",
      );
    }

    try {
      return await tx.borrowRequest.create({
        data: {
          studentId,
          bookId,
          status: "PENDING",
        },
        include: requestInclude,
      });
    } catch (error) {
      if (error?.code === "P2002") {
        throw ApiError.conflict(
          "OPEN_REQUEST_EXISTS",
          "You already have an open request for this book.",
        );
      }
      throw error;
    }
  });

  return toRequestDto(request);
}

export async function listBorrowRequests(user, query) {
  const where = {};

  if (user.role === "STUDENT") {
    where.studentId = user.id;
  } else if (query.studentId) {
    where.studentId = query.studentId;
  }

  if (query.bookId) where.bookId = query.bookId;
  if (query.status) where.status = query.status;

  const [requests, total] = await Promise.all([
    prisma.borrowRequest.findMany({
      where,
      include: requestInclude,
      orderBy: { requestDate: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.borrowRequest.count({ where }),
  ]);

  return {
    data: requests.map(toRequestDto),
    meta: paginationMeta(query.page, query.limit, total),
  };
}

export async function approveBorrowRequest(requestId, librarianId) {
  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "borrow_requests" WHERE "id" = CAST(${requestId} AS uuid) FOR UPDATE`;

    const request = await tx.borrowRequest.findUnique({
      where: { id: requestId },
      include: { book: true },
    });
    if (!request) {
      throw ApiError.notFound("Borrowing request not found.");
    }
    if (request.status !== "PENDING") {
      throw ApiError.conflict(
        "REQUEST_NOT_PENDING",
        "Only pending requests can be approved.",
      );
    }
    if (request.book.archivedAt) {
      throw ApiError.conflict("BOOK_ARCHIVED", "This book is no longer available.");
    }

    await assertBorrowingLimit(tx, request.studentId);

    let reservedCopy = null;
    for (let attempt = 0; attempt < 3 && !reservedCopy; attempt += 1) {
      const candidate = await tx.bookCopy.findFirst({
        where: {
          bookId: request.bookId,
          status: "AVAILABLE",
          archivedAt: null,
        },
        orderBy: { copyNumber: "asc" },
      });

      if (!candidate) break;

      const claimed = await tx.bookCopy.updateMany({
        where: {
          id: candidate.id,
          status: "AVAILABLE",
          archivedAt: null,
        },
        data: { status: "RESERVED" },
      });

      if (claimed.count === 1) {
        reservedCopy = candidate;
      }
    }

    if (!reservedCopy) {
      throw ApiError.conflict(
        "NO_COPIES_AVAILABLE",
        "No copy of this book is currently available for approval.",
      );
    }

    const updated = await tx.borrowRequest.updateMany({
      where: { id: requestId, status: "PENDING" },
      data: {
        status: "APPROVED",
        reservedCopyId: reservedCopy.id,
        decidedAt: new Date(),
        decidedById: librarianId,
      },
    });

    if (updated.count !== 1) {
      throw ApiError.conflict(
        "REQUEST_STATUS_CHANGED",
        "This request was updated by another user. Please refresh and try again.",
      );
    }

    return tx.borrowRequest.findUnique({
      where: { id: requestId },
      include: requestInclude,
    });
  });

  return toRequestDto(result);
}

export async function rejectBorrowRequest(requestId, librarianId) {
  return decideRequest(requestId, librarianId, "REJECTED");
}

async function decideRequest(requestId, librarianId, status) {
  const existing = await prisma.borrowRequest.findUnique({
    where: { id: requestId },
    select: { id: true, status: true },
  });
  if (!existing) {
    throw ApiError.notFound("Borrowing request not found.");
  }
  if (existing.status !== "PENDING") {
    throw ApiError.conflict(
      "REQUEST_NOT_PENDING",
      "Only pending requests can be reviewed.",
    );
  }

  const updated = await prisma.borrowRequest.updateMany({
    where: { id: requestId, status: "PENDING" },
    data: {
      status,
      decidedAt: new Date(),
      decidedById: librarianId,
    },
  });

  if (updated.count !== 1) {
    throw ApiError.conflict(
      "REQUEST_STATUS_CHANGED",
      "This request was updated by another user. Please refresh and try again.",
    );
  }

  const request = await loadRequest(requestId);
  return toRequestDto(request);
}

export async function cancelBorrowRequest(requestId, studentId) {
  const request = await prisma.borrowRequest.findFirst({
    where: { id: requestId, studentId },
    select: { id: true, status: true },
  });
  if (!request) {
    throw ApiError.notFound("Borrowing request not found.");
  }
  if (request.status !== "PENDING") {
    throw ApiError.conflict(
      "REQUEST_NOT_CANCELLABLE",
      "Only pending requests can be cancelled.",
    );
  }

  const updated = await prisma.borrowRequest.updateMany({
    where: { id: requestId, studentId, status: "PENDING" },
    data: { status: "CANCELLED" },
  });

  if (updated.count !== 1) {
    throw ApiError.conflict(
      "REQUEST_STATUS_CHANGED",
      "This request was updated by another user. Please refresh and try again.",
    );
  }

  const cancelled = await loadRequest(requestId);
  return toRequestDto(cancelled);
}
