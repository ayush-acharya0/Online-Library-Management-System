import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import { createBorrowRequest, listBorrowRequests } from "../../api/borrowRequests.js";
import { getBook } from "../../api/books.js";
import { Alert } from "../../components/ui/Alert.jsx";
import { Badge } from "../../components/ui/Badge.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { PageLoader } from "../../components/ui/Spinner.jsx";
import { useToast } from "../../hooks/useToast.js";
import { formatLabel, getApiErrorMessage } from "../../lib/format.js";

export function BookDetailsPage() {
  const { id } = useParams();
  const toast = useToast();
  const [book, setBook] = useState(null);
  const [openRequest, setOpenRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [requestLoading, setRequestLoading] = useState(false);
  const [requestError, setRequestError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    setOpenRequest(null);
    setRequestError("");

    Promise.all([
      getBook(id, { signal: controller.signal }),
      listBorrowRequests({ bookId: id, limit: 10 }, { signal: controller.signal }),
    ])
      .then(([bookData, requestsResult]) => {
        setBook(bookData);
        const active = requestsResult.data.find(
          (req) => req.status === "PENDING" || req.status === "APPROVED",
        );
        setOpenRequest(active ?? null);
      })
      .catch((error) => {
        if (error.name !== "CanceledError") {
          setLoadError(getApiErrorMessage(error, "Unable to load this book."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  const handleRequest = async () => {
    setRequestLoading(true);
    setRequestError("");
    try {
      const created = await createBorrowRequest({ bookId: id });
      setOpenRequest(created);
      toast.success("Borrowing request submitted.");
    } catch (error) {
      setRequestError(getApiErrorMessage(error, "Unable to submit the request."));
    } finally {
      setRequestLoading(false);
    }
  };

  if (loading) return <PageLoader label="Loading book" />;

  if (loadError) {
    return (
      <div>
        <Link
          to="/student/catalog"
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Catalog
        </Link>
        <Alert variant="error" title="Book unavailable">
          {loadError}
        </Alert>
      </div>
    );
  }

  const available = book.availableCopies > 0;

  return (
    <div className="max-w-3xl">
      <Link
        to="/student/catalog"
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition hover:text-neutral-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Catalog
      </Link>

      <div className="rounded-lg border border-neutral-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{book.category}</Badge>
          <Badge tone={available ? "emerald" : "rose"} dot>
            {available ? "Available" : "Unavailable"}
          </Badge>
        </div>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-neutral-900">
          {book.title}
        </h1>
        <p className="mt-1 text-sm text-neutral-500">by {book.author}</p>

        <dl className="mt-6 grid gap-4 border-y border-neutral-100 py-4 sm:grid-cols-3">
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              ISBN
            </dt>
            <dd className="mt-1 font-mono text-xs text-neutral-800">{book.isbn}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              Publisher
            </dt>
            <dd className="mt-1 text-sm text-neutral-800">{book.publisher}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              Copies
            </dt>
            <dd className="mt-1 text-sm tabular-nums text-neutral-800">
              {book.availableCopies} available · {book.reservedCopies} reserved ·{" "}
              {book.borrowedCopies} on loan
            </dd>
          </div>
        </dl>

        {requestError ? (
          <Alert variant="error" className="mt-4">
            {requestError}
          </Alert>
        ) : null}

        {openRequest ? (
          <Alert variant="info" className="mt-4">
            You have an open request ({formatLabel(openRequest.status)}) for this
            book.{" "}
            <Link to="/student/requests" className="font-medium underline underline-offset-2">
              View requests
            </Link>
          </Alert>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button
            onClick={handleRequest}
            loading={requestLoading}
            disabled={!available || Boolean(openRequest)}
          >
            {openRequest ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Request {formatLabel(openRequest.status).toLowerCase()}
              </>
            ) : (
              "Request to borrow"
            )}
          </Button>
          {!available && !openRequest ? (
            <span className="text-xs text-neutral-500">
              All copies are currently reserved or on loan.
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
