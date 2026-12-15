import { prisma } from "../../lib/prisma.js";
import { todayDateOnly } from "../../utils/dates.js";
import { toLoanDto } from "../../utils/dto.js";

const loanInclude = {
  student: { select: { id: true, name: true, email: true } },
  copy: { include: { book: true } },
  fine: true,
  issuedBy: { select: { id: true, name: true } },
  returnedBy: { select: { id: true, name: true } },
};

export async function getStudentDashboard(studentId) {
  const today = todayDateOnly();

  const [
    activeLoans,
    pendingRequests,
    overdueCount,
    recentLoans,
    overdueLoans,
  ] = await Promise.all([
    prisma.loan.count({ where: { studentId, status: "ACTIVE" } }),
    prisma.borrowRequest.count({
      where: { studentId, status: "PENDING" },
    }),
    prisma.loan.count({
      where: {
        studentId,
        status: "ACTIVE",
        dueDate: { lt: today },
      },
    }),
    prisma.loan.findMany({
      where: { studentId },
      include: loanInclude,
      orderBy: { issueDate: "desc" },
      take: 5,
    }),
    prisma.loan.findMany({
      where: {
        studentId,
        status: "ACTIVE",
        dueDate: { lt: today },
      },
      include: loanInclude,
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
  ]);

  return {
    summary: {
      activeLoans,
      pendingRequests,
      overdueLoans: overdueCount,
    },
    recentLoans: recentLoans.map((loan) => toLoanDto(loan)),
    overdueLoans: overdueLoans.map((loan) => toLoanDto(loan)),
  };
}

export async function getLibrarianDashboard() {
  const today = todayDateOnly();

  const [
    totalBooks,
    totalCopies,
    availableCopies,
    reservedCopies,
    borrowedCopies,
    pendingRequests,
    overdueLoans,
  ] = await Promise.all([
    prisma.book.count({ where: { archivedAt: null } }),
    prisma.bookCopy.count({
      where: { archivedAt: null, book: { archivedAt: null } },
    }),
    prisma.bookCopy.count({
      where: {
        status: "AVAILABLE",
        archivedAt: null,
        book: { archivedAt: null },
      },
    }),
    prisma.bookCopy.count({
      where: {
        status: "RESERVED",
        archivedAt: null,
        book: { archivedAt: null },
      },
    }),
    prisma.bookCopy.count({
      where: {
        status: "ON_LOAN",
        archivedAt: null,
        book: { archivedAt: null },
      },
    }),
    prisma.borrowRequest.count({ where: { status: "PENDING" } }),
    prisma.loan.count({
      where: { status: "ACTIVE", dueDate: { lt: today } },
    }),
  ]);

  return {
    totalBooks,
    totalCopies,
    availableCopies,
    reservedCopies,
    borrowedCopies,
    pendingRequests,
    overdueLoans,
  };
}
