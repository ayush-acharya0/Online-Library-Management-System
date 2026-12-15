import api from "./client.js";

export async function listStudents(params, config = {}) {
  const response = await api.get("/students", { params, ...config });
  return response.data;
}

export async function getStudent(id, config = {}) {
  const response = await api.get(`/students/${id}`, config);
  return response.data.data;
}
