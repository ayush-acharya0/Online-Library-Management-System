export const ROLE_HOME = {
  STUDENT: "/student/dashboard",
  LIBRARIAN: "/librarian/dashboard",
};

export const REQUEST_STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "FULFILLED", label: "Issued" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const STATUS_TONES = {
  PENDING: "amber",
  APPROVED: "blue",
  REJECTED: "rose",
  CANCELLED: "neutral",
  FULFILLED: "emerald",
  ACTIVE: "blue",
  OVERDUE: "rose",
  RETURNED: "neutral",
  AVAILABLE: "emerald",
  RESERVED: "amber",
  ON_LOAN: "blue",
};
