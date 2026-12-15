import api from "./client.js";

export async function getStudentDashboard(config = {}) {
  const response = await api.get("/dashboard/student", config);
  return response.data.data;
}

export async function getLibrarianDashboard(config = {}) {
  const response = await api.get("/dashboard/librarian", config);
  return response.data.data;
}
