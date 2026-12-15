import {
  approveBorrowRequest,
  cancelBorrowRequest,
  createBorrowRequest,
  listBorrowRequests,
  rejectBorrowRequest,
} from "./borrowRequest.service.js";

export async function getBorrowRequests(req, res) {
  const result = await listBorrowRequests(req.user, req.validated.query);
  res.json(result);
}

export async function postBorrowRequest(req, res) {
  const request = await createBorrowRequest(req.user.id, req.validated.body);
  res.status(201).json({ data: request });
}

export async function approveRequest(req, res) {
  const request = await approveBorrowRequest(
    req.validated.params.id,
    req.user.id,
  );
  res.json({ data: request });
}

export async function rejectRequest(req, res) {
  const request = await rejectBorrowRequest(req.validated.params.id, req.user.id);
  res.json({ data: request });
}

export async function cancelRequest(req, res) {
  const request = await cancelBorrowRequest(
    req.validated.params.id,
    req.user.id,
  );
  res.json({ data: request });
}
