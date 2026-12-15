import { env } from "../config/env.js";

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function formatDateOnlyInTimeZone(date = new Date(), timeZone = env.APP_TIMEZONE) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function formatDateOnly(date) {
  if (typeof date === "string") {
    return date.slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

export function parseDateOnly(value) {
  if (value instanceof Date) {
    return new Date(
      Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()),
    );
  }

  if (typeof value !== "string" || !DATE_ONLY_RE.test(value)) {
    throw new Error(`Invalid date-only value: ${value}`);
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || formatDateOnly(date) !== value) {
    throw new Error(`Invalid date-only value: ${value}`);
  }
  return date;
}

export function todayDateOnly() {
  return parseDateOnly(formatDateOnlyInTimeZone());
}

export function addDaysToDateOnly(date, days) {
  const result = new Date(parseDateOnly(date).getTime());
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function daysBetweenDateOnly(start, end) {
  const startDate = parseDateOnly(start);
  const endDate = parseDateOnly(end);
  return Math.floor((endDate.getTime() - startDate.getTime()) / 86_400_000);
}

export function calculateOverdueDays(dueDate, referenceDate = new Date()) {
  const referenceDateOnly = formatDateOnlyInTimeZone(referenceDate);
  return Math.max(0, daysBetweenDateOnly(dueDate, referenceDateOnly));
}

export function calculateOverdueFine(dueDate, referenceDate = new Date()) {
  const overdueDays = calculateOverdueDays(dueDate, referenceDate);
  const ratePerDay = Number(env.FINE_PER_DAY);
  const amount = Math.round(overdueDays * ratePerDay * 100) / 100;

  return {
    overdueDays,
    ratePerDay,
    amount,
  };
}

export function defaultDueDate() {
  return addDaysToDateOnly(todayDateOnly(), env.LOAN_PERIOD_DAYS);
}
