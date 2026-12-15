import { prisma } from "../../lib/prisma.js";
import { ApiError } from "../../utils/api-error.js";
import { todayDateOnly } from "../../utils/dates.js";
import { toLoanDto, toRequestDto, toUserDto } from "../../utils/dto.js";
import { paginationMeta } from "../../utils/schemas.js";

const requestInclude = {
  student: { select: { id: true, name: true, email: true } },
  book: true,
  reservedCopy: true,
  decidedBy: { select: { id: true, name: true } },
};

const loanInclude = {
  student: { select: { id: true, name: true, email: true } },
  copy: { include: { book: true } },
  fine: true,
  issuedBy: { select: { id: true, name: true } },
  returnedBy: { select: { id: true, name: true } },
};

export async function listStudents({ search, page, limit }) {
  const where = { role: "STUDENT" };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }

  const [students, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: { id: true, name: true, email: true, createdAt: true },
      orderBy: { name: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  const ids = students.map((student) => student.id);
  const today = todayDateOnly();

  const [activeLoans, pendingRequests, overdueLoans] =
    ids.length === 0
      ? [[], [], []]
      : await Promise.all([
          prisma.loan.groupBy({
            by: ["studentId"],
            where: { studentId: { in: ids }, status: "ACTIVE" },
            _count: { _all: true },
          }),
          prisma.borrowRequest.groupBy({
            by: ["studentId"],
            where: { studentId: { in: ids }, status: "PENDING" },
            _count: { _all: true },
          }),
          prisma.loan.groupBy({
            by: ["studentId"],
            where: {
              studentId: { in: ids },
              status: "ACTIVE",
              dueDate: { lt: today },
            },
            _count: { _all: true },
          }),
        ]);

  const toMap = (rows) =>
    new Map(rows.map((row) => [row.studentId, row._count._all]));
  const activeMap = toMap(activeLoans);
  const pendingMap = toMap(pendingRequests);
  const overdueMap = toMap(overdueLoans);

  return {
    data: students.map((student) => ({
      id: student.id,
      name: student.name,
      email: student.email,
      createdAt: student.createdAt.toISOString(),
      activeLoans: activeMap.get(student.id) ?? 0,
      pendingRequests: pendingMap.get(student.id) ?? 0,
      overdueLoans: overdueMap.get(student.id) ?? 0,
    })),
    meta: paginationMeta(page, limit, total),
  };
}

export async function getStudentDetails(id) {
  const student = await prisma.user.findFirst({
    where: { id, role: "STUDENT" },
  });
  if (!student) {
    throw ApiError.notFound("Student not found.");
  }

  const today = todayDateOnly();

  const [activeLoans, pendingRequests, history, returnedTotal, fineTotal] =
    await Promise.all([
      prisma.loan.findMany({
        where: { studentId: id, status: "ACTIVE" },
        include: loanInclude,
        orderBy: { dueDate: "asc" },
      }),
      prisma.borrowRequest.findMany({
        where: { studentId: id, status: "PENDING" },
        include: requestInclude,
        orderBy: { requestDate: "desc" },
      }),
      prisma.loan.findMany({
        where: { studentId: id, status: "RETURNED" },
        include: loanInclude,
        orderBy: { returnDate: "desc" },
        take: 20,
      }),
      prisma.loan.count({ where: { studentId: id, status: "RETURNED" } }),
      prisma.fine.aggregate({
        where: { loan: { studentId: id } },
        _sum: { amount: true },
      }),
    ]);

  const overdueLoans = activeLoans.filter(
    (loan) => loan.dueDate.getTime() < today.getTime(),
  );

  return {
    ...toUserDto(student),
    stats: {
      activeLoans: activeLoans.length,
      pendingRequests: pendingRequests.length,
      overdueLoans: overdueLoans.length,
      returnedLoans: returnedTotal,
      totalFineAmount: Number(fineTotal._sum.amount ?? 0),
    },
    activeLoans: activeLoans.map((loan) => toLoanDto(loan)),
    pendingRequests: pendingRequests.map(toRequestDto),
    recentHistory: history.map((loan) => toLoanDto(loan)),
  };
}
