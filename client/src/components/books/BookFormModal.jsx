import { useState } from "react";
import { createBook, updateBook } from "../../api/books.js";
import { useToast } from "../../hooks/useToast.js";
import { getApiErrorMessage } from "../../lib/format.js";
import { Alert } from "../ui/Alert.jsx";
import { Button } from "../ui/Button.jsx";
import { Input } from "../ui/Input.jsx";
import { Modal } from "../ui/Modal.jsx";

const emptyForm = {
  title: "",
  author: "",
  isbn: "",
  publisher: "",
  category: "",
  quantity: "1",
};

function formFromBook(book) {
  if (!book) return { ...emptyForm };
  return {
    title: book.title,
    author: book.author,
    isbn: book.isbn,
    publisher: book.publisher,
    category: book.category,
    quantity: String(book.quantity),
  };
}

const fields = [
  { key: "title", label: "Title", placeholder: "Book title" },
  { key: "author", label: "Author", placeholder: "Author name" },
  { key: "isbn", label: "ISBN", placeholder: "978..." },
  { key: "publisher", label: "Publisher", placeholder: "Publisher" },
  { key: "category", label: "Category", placeholder: "e.g. Fiction" },
];

export function BookFormModal({ open, onClose, book, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(book);
  const [form, setForm] = useState(() => formFromBook(book));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const updateField = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setServerError("");
  };

  const validate = () => {
    const nextErrors = {};
    for (const field of fields) {
      if (!form[field.key].trim()) nextErrors[field.key] = `${field.label} is required.`;
    }

    const quantity = Number(form.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      nextErrors.quantity = "Quantity must be a whole number of at least 1.";
    } else if (quantity > 1000) {
      nextErrors.quantity = "Quantity cannot exceed 1000.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setServerError("");
    const payload = {
      title: form.title.trim(),
      author: form.author.trim(),
      isbn: form.isbn.trim(),
      publisher: form.publisher.trim(),
      category: form.category.trim(),
      quantity: Number(form.quantity),
    };

    try {
      const saved = isEdit
        ? await updateBook(book.id, payload)
        : await createBook(payload);
      toast.success(isEdit ? "Book updated." : "Book added.");
      onSaved?.(saved);
      onClose();
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Unable to save this book."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit book" : "Add book"}
      description={
        isEdit
          ? "Update catalog details or physical copy count."
          : "Add a title and set the number of physical copies."
      }
      size="lg"
      closeDisabled={saving}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="book-form" loading={saving}>
            {isEdit ? "Save changes" : "Add book"}
          </Button>
        </>
      }
    >
      {serverError ? (
        <Alert variant="error" className="mb-4">
          {serverError}
        </Alert>
      ) : null}

      <form id="book-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid gap-3.5 sm:grid-cols-2">
          {fields.map((field) => (
            <Input
              key={field.key}
              label={field.label}
              placeholder={field.placeholder}
              value={form[field.key]}
              onChange={updateField(field.key)}
              error={errors[field.key]}
              disabled={saving}
              wrapperClassName={
                field.key === "title" || field.key === "publisher"
                  ? "sm:col-span-2"
                  : undefined
              }
            />
          ))}
          <Input
            label="Physical copies"
            type="number"
            min="1"
            max="1000"
            step="1"
            value={form.quantity}
            onChange={updateField("quantity")}
            error={errors.quantity}
            hint={
              isEdit
                ? "Cannot be below reserved or on-loan copies."
                : "Tracked individually."
            }
            disabled={saving}
          />
        </div>
      </form>
    </Modal>
  );
}
