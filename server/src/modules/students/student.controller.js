import { getStudentDetails, listStudents } from "./student.service.js";

export async function getStudents(req, res) {
  const result = await listStudents(req.validated.query);
  res.json(result);
}

export async function getStudentById(req, res) {
  const student = await getStudentDetails(req.validated.params.id);
  res.json({ data: student });
}
