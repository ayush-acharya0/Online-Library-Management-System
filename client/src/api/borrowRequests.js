import api from "./client.js";

export async function listBorrowRequests(params, config = {}) {
  const response = await api.get("/borrow-requests", { params, ...config });
  return response.data;
}

export async function createBorrowRequest(payload) {
  const response = await api.post("/borrow-requests", payload);
  return response.data.data;
}

export async function cancelBorrowRequest(id) {
  const response = await api.patch(`/borrow-requests/${id}/cancel`);
  return response.data.data;
}

export async function approveBorrowRequest(id) {
  const response = await api.patch(`/borrow-requests/${id}/approve`);
  return response.data.data;
}

export async function rejectBorrowRequest(id) {
  const response = await api.patch(`/borrow-requests/${id}/reject`);
  return response.data.data;
}
