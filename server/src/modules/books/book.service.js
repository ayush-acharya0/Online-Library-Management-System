import { prisma } from "../../lib/prisma.js";
import { ApiError } from "../../utils/api-error.js";
import { toBookDto } from "../../utils/dto.js";
import { paginationMeta } from "../../utils/schemas.js";

export async function getCopyCounts(bookIds) {
  if (bookIds.length === 0) return new Map();

  const grouped = await prisma.bookCopy.groupBy({
    by: ["bookId", "status"],
    where: {
      bookId: { in: bookIds },
      archivedAt: null,
    },
    _count: { _all: true },
  });

  const counts = new Map(bookIds.map((id) => [id, {}]));
  for (const row of grouped) {
    counts.get(row.bookId)[row.status] = row._count._all;
  }
  return counts;
}

export async function listBooks({ search, category, availability, page, limit }) {
  const where = { archivedAt: null };

  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { author: { contains: search, mode: "insensitive" } },
      { isbn: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
    ];
  }

  if (category) {
    where.category = { equals: category, mode: "insensitive" };
  }

  if (availability === "available") {
    where.copies = {
      some: { status: "AVAILABLE", archivedAt: null },
    };
  } else if (availability === "unavailable") {
    where.copies = {
      none: { status: "AVAILABLE", archivedAt: null },
    };
  }

  const [books, total] = await Promise.all([
    prisma.book.findMany({
      where,
      orderBy: { title: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.book.count({ where }),
  ]);

  const counts = await getCopyCounts(books.map((book) => book.id));

  return {
    data: books.map((book) => toBookDto(book, counts.get(book.id))),
    meta: paginationMeta(page, limit, total),
  };
}

export async function getBook(id) {
  const book = await prisma.book.findFirst({
    where: { id, archivedAt: null },
  });
  if (!book) {
    throw ApiError.notFound("Book not found.");
  }

  const counts = await getCopyCounts([book.id]);
  return toBookDto(book, counts.get(book.id));
}

export async function listCategories() {
  const rows = await prisma.book.findMany({
    where: { archivedAt: null },
    select: { category: true },
    distinct: ["category"],
    orderBy: { category: "asc" },
  });
  return rows.map((row) => row.category);
}

async function ensureUniqueIsbn(tx, isbn, excludeId = null) {
  const existing = await tx.book.findFirst({
    where: {
      isbn,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });

  if (existing) {
    throw ApiError.conflict(
      "ISBN_ALREADY_EXISTS",
      "A book with this ISBN already exists.",
    );
  }
}

export async function createBook(input) {
  const book = await prisma.$transaction(async (tx) => {
    await ensureUniqueIsbn(tx, input.isbn);

    const created = await tx.book.create({
      data: {
        title: input.title,
        author: input.author,
        isbn: input.isbn,
        publisher: input.publisher,
        category: input.category,
        quantity: input.quantity,
      },
    });

    await tx.bookCopy.createMany({
      data: Array.from({ length: input.quantity }, (_, index) => ({
        bookId: created.id,
        copyNumber: index + 1,
      })),
    });

    return created;
  });

  return getBook(book.id);
}

export async function updateBook(id, input) {
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "books" WHERE "id" = CAST(${id} AS uuid) FOR UPDATE`;

    const existing = await tx.book.findFirst({
      where: { id, archivedAt: null },
    });
    if (!existing) {
      throw ApiError.notFound("Book not found.");
    }

    if (input.isbn && input.isbn !== existing.isbn) {
      await ensureUniqueIsbn(tx, input.isbn, id);
    }

    const targetQuantity = input.quantity ?? existing.quantity;
    const activeCopyCount = await tx.bookCopy.count({
      where: { bookId: id, archivedAt: null },
    });

    if (targetQuantity > activeCopyCount) {
      const maxCopy = await tx.bookCopy.aggregate({
        where: { bookId: id },
        _max: { copyNumber: true },
      });
      const start = (maxCopy._max.copyNumber ?? 0) + 1;
      const toCreate = targetQuantity - activeCopyCount;

      await tx.bookCopy.createMany({
        data: Array.from({ length: toCreate }, (_, index) => ({
          bookId: id,
          copyNumber: start + index,
        })),
      });
    } else if (targetQuantity < activeCopyCount) {
      const removeCount = activeCopyCount - targetQuantity;
      const removable = await tx.bookCopy.findMany({
        where: {
          bookId: id,
          archivedAt: null,
          status: "AVAILABLE",
        },
        orderBy: { copyNumber: "desc" },
        take: removeCount,
        select: { id: true },
      });

      if (removable.length < removeCount) {
        throw ApiError.conflict(
          "QUANTITY_BELOW_ACTIVE_COPIES",
          "The quantity cannot be lower than the number of copies that are reserved or on loan.",
          { requestedQuantity: targetQuantity },
        );
      }

      const archived = await tx.bookCopy.updateMany({
        where: {
          id: { in: removable.map((copy) => copy.id) },
          status: "AVAILABLE",
          archivedAt: null,
        },
        data: { archivedAt: new Date() },
      });

      if (archived.count !== removeCount) {
        throw ApiError.conflict(
          "INVENTORY_CHANGED",
          "Book availability changed while updating. Please try again.",
        );
      }
    }

    await tx.book.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.author !== undefined ? { author: input.author } : {}),
        ...(input.isbn !== undefined ? { isbn: input.isbn } : {}),
        ...(input.publisher !== undefined ? { publisher: input.publisher } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        quantity: targetQuantity,
      },
    });
  });

  return getBook(id);
}

export async function deleteBook(id) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "books" WHERE "id" = CAST(${id} AS uuid) FOR UPDATE`;

    const book = await tx.book.findFirst({
      where: { id, archivedAt: null },
    });
    if (!book) {
      throw ApiError.notFound("Book not found.");
    }

    const [activeCopies, openRequests] = await Promise.all([
      tx.bookCopy.count({
        where: {
          bookId: id,
          archivedAt: null,
          status: { in: ["RESERVED", "ON_LOAN"] },
        },
      }),
      tx.borrowRequest.count({
        where: { bookId: id, status: { in: ["PENDING", "APPROVED"] } },
      }),
    ]);

    if (activeCopies > 0 || openRequests > 0) {
      throw ApiError.conflict(
        "BOOK_HAS_ACTIVE_RECORDS",
        "This book has active loans or open borrowing requests and cannot be deleted.",
      );
    }

    const [requestHistory, loanHistory] = await Promise.all([
      tx.borrowRequest.count({ where: { bookId: id } }),
      tx.loan.count({ where: { copy: { bookId: id } } }),
    ]);

    if (requestHistory === 0 && loanHistory === 0) {
      await tx.book.delete({ where: { id } });
      return { deleted: true, archived: false };
    }

    const now = new Date();
    await tx.bookCopy.updateMany({
      where: { bookId: id, archivedAt: null },
      data: { archivedAt: now },
    });
    await tx.book.update({
      where: { id },
      data: { archivedAt: now },
    });

    return { deleted: true, archived: true };
  });
}
