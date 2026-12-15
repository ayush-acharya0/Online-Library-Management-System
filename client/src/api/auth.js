import api from "./client.js";

export async function register(payload) {
  const response = await api.post("/auth/register", payload);
  return response.data.data.user;
}

export async function login(payload) {
  const response = await api.post("/auth/login", payload);
  return response.data.data.user;
}

export async function logout() {
  await api.post("/auth/logout");
}

export async function me() {
  const response = await api.get("/auth/me");
  return response.data.data.user;
}
