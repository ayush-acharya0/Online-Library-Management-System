import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList } from "lucide-react";
import {
  cancelBorrowRequest,
  listBorrowRequests,
} from "../../api/borrowRequests.js";
import { Alert } from "../../components/ui/Alert.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { PageHeader } from "../../components/ui/PageHeader.jsx";
import { PageLoader } from "../../components/ui/Spinner.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useToast } from "../../hooks/useToast.js";
import { cn } from "../../lib/cn.js";
import { REQUEST_STATUS_OPTIONS } from "../../lib/constants.js";
import { formatDate, getApiErrorMessage } from "../../lib/format.js";
import { buttonClasses } from "../../lib/button-styles.js";

export function MyRequestsPage() {
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    listBorrowRequests(
      { status: status || undefined, page, limit: 10 },
      { signal: controller.signal },
    )
      .then(setResult)
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(getApiErrorMessage(requestError, "Unable to load your requests."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [status, page, refreshKey]);

  const handleCancel = async () => {
    if (!selectedRequest) return;
    setCancelling(true);
    try {
      await cancelBorrowRequest(selectedRequest.id);
      toast.success("Borrowing request cancelled.");
      setSelectedRequest(null);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      toast.error(getApiErrorMessage(requestError, "Unable to cancel the request."));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Requests"
        actions={
          <Link to="/student/catalog" className={buttonClasses({ variant: "outline" })}>
            Browse catalog
          </Link>
        }
      />

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {REQUEST_STATUS_OPTIONS.map((option) => (
          <button
            key={option.value || "all"}
            type="button"
            onClick={() => {
              setStatus(option.value);
              setPage(1);
            }}
            className={cn(
              "whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition",
              status === option.value
                ? "bg-neutral-900 text-white"
                : "border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {error ? (
        <Alert variant="error" title="Requests unavailable">
          {error}
        </Alert>
      ) : loading ? (
        <PageLoader label="Loading requests" />
      ) : result.data.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={status ? "No requests with this status" : "No borrowing requests"}
          description={
            status
              ? "Try another status filter."
              : "Requests you submit from the catalog appear here."
          }
          action={
            <Link to="/student/catalog" className={buttonClasses({ size: "sm", variant: "outline" })}>
              Browse catalog
            </Link>
          }
        />
      ) : (
        <div className="table-shell">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Requested</th>
                  <th>Status</th>
                  <th>Review</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <p className="font-medium text-neutral-900">{request.book?.title}</p>
                      <p className="text-xs text-neutral-500">{request.book?.author}</p>
                    </td>
                    <td className="whitespace-nowrap text-xs tabular-nums text-neutral-500">
                      {formatDate(request.requestDate)}
                    </td>
                    <td>
                      <StatusBadge status={request.status} />
                    </td>
                    <td className="text-xs text-neutral-500 tabular-nums">
                      <p>
                        {request.decidedAt
                          ? formatDate(request.decidedAt)
                          : "Pending"}
                      </p>
                      {request.reservedCopy ? (
                        <p className="mt-0.5 font-mono text-[11px] text-neutral-400">
                          Copy #{request.reservedCopy.copyNumber}
                        </p>
                      ) : null}
                    </td>
                    <td>
                      <div className="flex justify-end">
                        {request.status === "PENDING" ? (
                          <Button
                            size="sm"
                            variant="dangerOutline"
                            onClick={() => setSelectedRequest(request)}
                          >
                            Cancel
                          </Button>
                        ) : (
                          <span className="text-xs text-neutral-300">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={result.meta} onChange={setPage} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        onConfirm={handleCancel}
        title="Cancel request"
        confirmLabel="Cancel request"
        loading={cancelling}
        description={
          selectedRequest
            ? `Remove your pending request for “${selectedRequest.book?.title}”?`
            : ""
        }
      />
    </div>
  );
}
