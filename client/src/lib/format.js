const dateFormatter = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseDisplayDate(value) {
  if (typeof value === "string" && DATE_ONLY_RE.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  return value instanceof Date ? value : new Date(value);
}

export function formatDate(value) {
  if (!value) return "—";
  const date = parseDisplayDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  return dateFormatter.format(date);
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = parseDisplayDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  return dateTimeFormatter.format(date);
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "NPR",
    minimumFractionDigits: 2,
  }).format(Number(amount ?? 0));
}

export function formatLabel(value) {
  if (!value) return "";
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function toInputDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDaysToInputDate(days, date = new Date()) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return toInputDate(copy);
}

export function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function getApiErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error?.response) {
    return error?.message === "Network Error"
      ? "Cannot reach the server. Check that the API is running."
      : fallback;
  }

  const apiError = error.response.data?.error;
  if (!apiError) return fallback;

  if (apiError.details?.length) {
    return apiError.details.map((detail) => detail.message).join(" ");
  }

  return apiError.message || fallback;
}
