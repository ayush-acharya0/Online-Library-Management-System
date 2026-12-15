import api from "./client.js";

export async function listBooks(params, config = {}) {
  const response = await api.get("/books", { params, ...config });
  return response.data;
}

export async function getBook(id, config = {}) {
  const response = await api.get(`/books/${id}`, config);
  return response.data.data;
}

export async function getCategories(config = {}) {
  const response = await api.get("/books/categories", config);
  return response.data.data;
}

export async function createBook(payload) {
  const response = await api.post("/books", payload);
  return response.data.data;
}

export async function updateBook(id, payload) {
  const response = await api.put(`/books/${id}`, payload);
  return response.data.data;
}

export async function deleteBook(id) {
  const response = await api.delete(`/books/${id}`);
  return response.data.data;
}
