import {
  createBook,
  deleteBook,
  getBook,
  listBooks,
  listCategories,
  updateBook,
} from "./book.service.js";

export async function getBooks(req, res) {
  const result = await listBooks(req.validated.query);
  res.json(result);
}

export async function getBookById(req, res) {
  const book = await getBook(req.validated.params.id);
  res.json({ data: book });
}

export async function getCategories(_req, res) {
  const categories = await listCategories();
  res.json({ data: categories });
}

export async function postBook(req, res) {
  const book = await createBook(req.validated.body);
  res.status(201).json({ data: book });
}

export async function putBook(req, res) {
  const book = await updateBook(req.validated.params.id, req.validated.body);
  res.json({ data: book });
}

export async function removeBook(req, res) {
  const result = await deleteBook(req.validated.params.id);
  res.json({ data: result });
}
