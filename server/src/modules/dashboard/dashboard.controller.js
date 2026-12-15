import { getLibrarianDashboard, getStudentDashboard } from "./dashboard.service.js";

export async function getStudentDashboardData(req, res) {
  const data = await getStudentDashboard(req.user.id);
  res.json({ data });
}

export async function getLibrarianDashboardData(_req, res) {
  const data = await getLibrarianDashboard();
  res.json({ data });
}
