import { issueLoan, listLoans, listOverdueLoans, returnLoan } from "./loan.service.js";

export async function getLoans(req, res) {
  const result = await listLoans(req.user, req.validated.query);
  res.json(result);
}

export async function getOverdueLoans(req, res) {
  const result = await listOverdueLoans(req.validated.query);
  res.json(result);
}

export async function postIssueLoan(req, res) {
  const loan = await issueLoan(req.user.id, req.validated.body);
  res.status(201).json({ data: loan });
}

export async function postReturnLoan(req, res) {
  const loan = await returnLoan(req.validated.params.id, req.user.id);
  res.json({ data: loan });
}
