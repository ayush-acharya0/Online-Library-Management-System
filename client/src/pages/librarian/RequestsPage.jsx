import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ClipboardList } from "lucide-react";
import {
  approveBorrowRequest,
  listBorrowRequests,
  rejectBorrowRequest,
} from "../../api/borrowRequests.js";
import { IssueLoanModal } from "../../components/borrowing/IssueLoanModal.jsx";
import { Alert } from "../../components/ui/Alert.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { PageHeader } from "../../components/ui/PageHeader.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { PageLoader } from "../../components/ui/Spinner.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useToast } from "../../hooks/useToast.js";
import { cn } from "../../lib/cn.js";
import { formatDate, getApiErrorMessage } from "../../lib/format.js";

const TABS = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "FULFILLED", label: "Issued" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "ALL", label: "All" },
];

const acceptedStatuses = new Set(TABS.map((tab) => tab.value));

export function RequestsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedStatus = searchParams.get("status") ?? "PENDING";
  const status = acceptedStatuses.has(requestedStatus) ? requestedStatus : "PENDING";
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [approvingId, setApprovingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [issueTarget, setIssueTarget] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    listBorrowRequests(
      { status: status === "ALL" ? undefined : status, page, limit: 12 },
      { signal: controller.signal },
    )
      .then(setResult)
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(getApiErrorMessage(requestError, "Unable to load borrowing requests."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [status, page, refreshKey]);

  const refresh = () => setRefreshKey((key) => key + 1);

  const handleApprove = async (request) => {
    setApprovingId(request.id);
    try {
      await approveBorrowRequest(request.id);
      toast.success(`Approved. A copy of “${request.book?.title}” is reserved.`);
      refresh();
    } catch (requestError) {
      toast.error(getApiErrorMessage(requestError, "Unable to approve this request."));
    } finally {
      setApprovingId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    setRejecting(true);
    try {
      await rejectBorrowRequest(rejectTarget.id);
      toast.success("Request rejected.");
      setRejectTarget(null);
      refresh();
    } catch (requestError) {
      toast.error(getApiErrorMessage(requestError, "Unable to reject this request."));
    } finally {
      setRejecting(false);
    }
  };

  return (
    <div>
      <PageHeader title="Requests" />

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setPage(1);
              setSearchParams({ status: tab.value }, { replace: true });
            }}
            className={cn(
              "whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition",
              status === tab.value
                ? "bg-neutral-900 text-white"
                : "border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900",
            )}
          >
            {tab.label}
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
          title={
            status === "PENDING"
              ? "No pending requests"
              : "No requests with this status"
          }
          description={
            status === "PENDING"
              ? "New student requests will appear here."
              : "Try another status tab."
          }
        />
      ) : (
        <div className="table-shell">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Student</th>
                  <th>Requested</th>
                  <th>Status</th>
                  <th>Review</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <p className="font-medium text-neutral-900">{request.book?.title}</p>
                      <p className="text-xs text-neutral-500">{request.book?.author}</p>
                    </td>
                    <td>
                      <p className="font-medium text-neutral-800">{request.student?.name}</p>
                      <p className="text-xs text-neutral-500">{request.student?.email}</p>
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
                          : "—"}
                      </p>
                      {request.reservedCopy ? (
                        <p className="mt-0.5 font-mono text-[11px] text-neutral-500">
                          Copy #{request.reservedCopy.copyNumber}
                        </p>
                      ) : null}
                    </td>
                    <td>
                      <div className="flex justify-end gap-1.5">
                        {request.status === "PENDING" ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() => handleApprove(request)}
                              loading={approvingId === request.id}
                              disabled={Boolean(approvingId) && approvingId !== request.id}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="dangerOutline"
                              onClick={() => setRejectTarget(request)}
                              disabled={Boolean(approvingId)}
                            >
                              Reject
                            </Button>
                          </>
                        ) : request.status === "APPROVED" ? (
                          <Button size="sm" onClick={() => setIssueTarget(request)}>
                            Issue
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
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        onConfirm={handleReject}
        title="Reject request"
        confirmLabel="Reject"
        loading={rejecting}
        description={
          rejectTarget
            ? `Reject request for “${rejectTarget.book?.title}” by ${rejectTarget.student?.name}?`
            : ""
        }
      />

      {issueTarget ? (
        <IssueLoanModal
          key={issueTarget.id}
          open
          request={issueTarget}
          onClose={() => setIssueTarget(null)}
          onIssued={refresh}
        />
      ) : null}
    </div>
  );
}
