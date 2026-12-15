import api from "./client.js";

export async function listLoans(params, config = {}) {
  const response = await api.get("/loans", { params, ...config });
  return response.data;
}

export async function listOverdueLoans(params, config = {}) {
  const response = await api.get("/loans/overdue", { params, ...config });
  return response.data;
}

export async function issueLoan(payload) {
  const response = await api.post("/loans/issue", payload);
  return response.data.data;
}

export async function returnLoan(id) {
  const response = await api.post(`/loans/${id}/return`);
  return response.data.data;
}
