import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Library, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { deleteBook, listBooks } from "../../api/books.js";
import { BookFormModal } from "../../components/books/BookFormModal.jsx";
import { Alert } from "../../components/ui/Alert.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { PageHeader } from "../../components/ui/PageHeader.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { PageLoader, Spinner } from "../../components/ui/Spinner.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { useToast } from "../../hooks/useToast.js";
import { getApiErrorMessage } from "../../lib/format.js";

const PAGE_SIZE = 15;

export function ManageBooksPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const debouncedSearch = useDebounce(search);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const updateParams = (updates) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(updates)) {
          if (!value || (key === "page" && value <= 1)) {
            next.delete(key);
          } else {
            next.set(key, String(value));
          }
        }
        return next;
      },
      { replace: true },
    );
  };

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    if ((searchParams.get("search") ?? "") !== trimmed) {
      updateParams({ search: trimmed, page: 1 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    listBooks(
      {
        search: debouncedSearch.trim() || undefined,
        page,
        limit: PAGE_SIZE,
      },
      { signal: controller.signal },
    )
      .then(setResult)
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(getApiErrorMessage(requestError, "Unable to load the inventory."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedSearch, page, refreshKey]);

  const openAdd = () => {
    setEditingBook(null);
    setFormOpen(true);
  };

  const openEdit = (book) => {
    setEditingBook(book);
    setFormOpen(true);
  };

  const handleSaved = () => {
    setRefreshKey((key) => key + 1);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await deleteBook(deleteTarget.id);
      toast.success(
        response.archived
          ? "Book archived. Historical borrowing records were preserved."
          : "Book deleted permanently.",
      );
      setDeleteTarget(null);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      toast.error(getApiErrorMessage(requestError, "Unable to delete this book."));
    } finally {
      setDeleting(false);
    }
  };

  const isInitialLoading = loading && !result.meta;

  return (
    <div>
      <PageHeader
        title="Inventory"
        actions={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Add book
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          placeholder="Search title, author, category, or ISBN"
          icon={Search}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          wrapperClassName="w-full sm:max-w-sm"
          rightElement={
            search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null
          }
        />
        <div className="flex items-center gap-2 text-xs text-neutral-500 tabular-nums">
          {loading && result.meta ? <Spinner className="h-3.5 w-3.5" /> : null}
          <span>
            {result.meta?.total ?? 0} {result.meta?.total === 1 ? "title" : "titles"}
          </span>
        </div>
      </div>

      {error ? (
        <Alert variant="error" title="Inventory unavailable">
          {error}
        </Alert>
      ) : isInitialLoading ? (
        <PageLoader label="Loading inventory" />
      ) : result.data.length === 0 ? (
        <EmptyState
          icon={Library}
          title={search ? "No books match your search" : "No books in inventory"}
          description={
            search
              ? "Try a different title, author, category, or ISBN."
              : "Add your first title to the catalog."
          }
          action={
            search ? (
              <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                Clear search
              </Button>
            ) : (
              <Button size="sm" onClick={openAdd}>
                Add book
              </Button>
            )
          }
        />
      ) : (
        <div className={`table-shell transition ${loading ? "opacity-60" : ""}`}>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>ISBN</th>
                  <th>Category</th>
                  <th className="text-right">Copies</th>
                  <th>Availability</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((book) => (
                  <tr key={book.id}>
                    <td>
                      <p className="font-medium text-neutral-900">{book.title}</p>
                      <p className="text-xs text-neutral-500">{book.author}</p>
                    </td>
                    <td className="whitespace-nowrap font-mono text-xs text-neutral-500">
                      {book.isbn}
                    </td>
                    <td className="text-xs text-neutral-600">{book.category}</td>
                    <td className="text-right font-medium tabular-nums text-neutral-900">
                      {book.quantity}
                    </td>
                    <td className="whitespace-nowrap text-xs tabular-nums">
                      <span
                        className={
                          book.availableCopies > 0
                            ? "font-medium text-emerald-700"
                            : "font-medium text-rose-600"
                        }
                      >
                        {book.availableCopies} available
                      </span>
                      {book.reservedCopies > 0 ? (
                        <span className="text-neutral-400">
                          {" "}
                          · {book.reservedCopies} reserved
                        </span>
                      ) : null}
                      {book.borrowedCopies > 0 ? (
                        <span className="text-neutral-400">
                          {" "}
                          · {book.borrowedCopies} on loan
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(book)}
                          className="rounded-md p-1.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                          aria-label={`Edit ${book.title}`}
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(book)}
                          className="rounded-md p-1.5 text-neutral-500 transition hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Delete ${book.title}`}
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            meta={result.meta}
            onChange={(nextPage) => updateParams({ page: nextPage })}
          />
        </div>
      )}

      {formOpen ? (
        <BookFormModal
          key={editingBook?.id ?? "new-book"}
          open
          book={editingBook}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove book"
        confirmLabel="Remove"
        loading={deleting}
        description={
          deleteTarget
            ? `Remove “${deleteTarget.title}” from the active catalog? Books with history are archived; books with active loans or open requests cannot be removed.`
            : ""
        }
      />
    </div>
  );
}
