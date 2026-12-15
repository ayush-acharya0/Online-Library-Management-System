import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BookOpen, Search, X } from "lucide-react";
import { listBooks, getCategories } from "../../api/books.js";
import { Alert } from "../../components/ui/Alert.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { PageHeader } from "../../components/ui/PageHeader.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { Select } from "../../components/ui/Select.jsx";
import { BookCard } from "../../components/books/BookCard.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { getApiErrorMessage } from "../../lib/format.js";

const PAGE_SIZE = 12;

function BookSkeletons() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="rounded-lg border border-neutral-200 bg-white p-4"
        >
          <div className="skeleton h-3 w-20" />
          <div className="skeleton mt-3 h-4 w-4/5" />
          <div className="skeleton mt-2 h-3 w-1/2" />
          <div className="mt-5 flex justify-between border-t border-neutral-100 pt-3">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-3 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const debouncedSearch = useDebounce(search);
  const category = searchParams.get("category") ?? "";
  const availability = searchParams.get("availability") ?? "all";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [categories, setCategories] = useState([]);
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const updateParams = (updates) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(updates)) {
          if (!value || (key === "availability" && value === "all") || (key === "page" && value <= 1)) {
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
    const controller = new AbortController();
    getCategories({ signal: controller.signal })
      .then(setCategories)
      .catch(() => {});
    return () => controller.abort();
  }, []);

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
        category: category || undefined,
        availability,
        page,
        limit: PAGE_SIZE,
      },
      { signal: controller.signal },
    )
      .then(setResult)
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(getApiErrorMessage(requestError, "Unable to load the catalog."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedSearch, category, availability, page]);

  const hasFilters = Boolean(search || category || availability !== "all");

  const resetFilters = () => {
    setSearch("");
    setSearchParams({}, { replace: true });
  };

  return (
    <div>
      <PageHeader title="Catalog" />

      <div className="mb-5 grid gap-3 rounded-lg border border-neutral-200 bg-white p-3 sm:grid-cols-[minmax(0,1fr)_180px_160px_auto] sm:items-end">
        <Input
          label="Search"
          placeholder="Title, author, ISBN, or category"
          icon={Search}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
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
        <Select
          label="Category"
          value={category}
          onChange={(event) => updateParams({ category: event.target.value, page: 1 })}
        >
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </Select>
        <Select
          label="Availability"
          value={availability}
          onChange={(event) => updateParams({ availability: event.target.value, page: 1 })}
        >
          <option value="all">All books</option>
          <option value="available">Available</option>
          <option value="unavailable">Unavailable</option>
        </Select>
        <Button variant="outline" onClick={resetFilters} disabled={!hasFilters}>
          Reset
        </Button>
      </div>

      {error ? (
        <Alert variant="error" title="Catalog unavailable">
          {error}
        </Alert>
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between text-xs text-neutral-500">
            <span className="tabular-nums">
              {loading
                ? "Searching..."
                : `${result.meta?.total ?? 0} ${result.meta?.total === 1 ? "book" : "books"}`}
            </span>
          </div>

          {loading ? <BookSkeletons /> : null}

          {!loading && result.data.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No books found"
              description="Try another search term or clear your filters."
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Clear filters
                  </Button>
                ) : null
              }
            />
          ) : null}

          {!loading && result.data.length > 0 ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {result.data.map((book) => (
                  <BookCard key={book.id} book={book} />
                ))}
              </div>
              <div className="mt-4 rounded-lg border border-neutral-200 bg-white">
                <Pagination
                  meta={result.meta}
                  onChange={(nextPage) => updateParams({ page: nextPage })}
                />
              </div>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
