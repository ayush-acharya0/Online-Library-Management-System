import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { listLoans, returnLoan } from "../../api/loans.js";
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
import {
  formatCurrency,
  formatDate,
  getApiErrorMessage,
} from "../../lib/format.js";
import { buttonClasses } from "../../lib/button-styles.js";

const TABS = [
  { value: "ACTIVE", label: "Active" },
  { value: "RETURNED", label: "Returned" },
];

export function LoansPage() {
  const toast = useToast();
  const [status, setStatus] = useState("ACTIVE");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [returnTarget, setReturnTarget] = useState(null);
  const [returning, setReturning] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    listLoans(
      { status, page, limit: 15 },
      { signal: controller.signal },
    )
      .then(setResult)
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(getApiErrorMessage(requestError, "Unable to load loans."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [status, page, refreshKey]);

  const handleReturn = async () => {
    if (!returnTarget) return;
    setReturning(true);
    try {
      const returnResponse = await returnLoan(returnTarget.id);
      if (returnResponse.fineAmount > 0) {
        toast.success(
          `Return recorded. Fine of ${formatCurrency(returnResponse.fineAmount)} saved.`,
        );
      } else {
        toast.success("Return recorded.");
      }
      setReturnTarget(null);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      toast.error(getApiErrorMessage(requestError, "Unable to record this return."));
    } finally {
      setReturning(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Loans"
        actions={
          <Link to="/librarian/overdue" className={buttonClasses({ variant: "outline" })}>
            Overdue list
          </Link>
        }
      />

      <div className="mb-4 flex gap-1.5">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setStatus(tab.value);
              setPage(1);
            }}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium transition",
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
        <Alert variant="error" title="Loans unavailable">
          {error}
        </Alert>
      ) : loading ? (
        <PageLoader label="Loading loans" />
      ) : result.data.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={status === "ACTIVE" ? "No active loans" : "No returned loans"}
          description={
            status === "ACTIVE"
              ? "Issue approved requests from the Requests page."
              : "Returned loans appear here."
          }
          action={
            status === "ACTIVE" ? (
              <Link to="/librarian/requests?status=APPROVED" className={buttonClasses({ size: "sm", variant: "outline" })}>
                Go to requests
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="table-shell">
          <div className="table-scroll">
            <table className="data-table min-w-[900px]">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Student</th>
                  <th>Issued</th>
                  <th>Due</th>
                  <th>{status === "ACTIVE" ? "Status" : "Returned"}</th>
                  <th className="text-right">Fine</th>
                  {status === "ACTIVE" ? <th className="text-right">Action</th> : null}
                </tr>
              </thead>
              <tbody>
                {result.data.map((loan) => {
                  const overdue = loan.overdueDays > 0;
                  return (
                    <tr
                      key={loan.id}
                      className={overdue && status === "ACTIVE" ? "bg-rose-50/40" : undefined}
                    >
                      <td>
                        <p className="font-medium text-neutral-900">{loan.book?.title}</p>
                        <p className="text-xs text-neutral-500">
                          {loan.book?.author} ·{" "}
                          <span className="font-mono">#{loan.copy?.copyNumber}</span>
                        </p>
                      </td>
                      <td>
                        <p className="font-medium text-neutral-800">{loan.student?.name}</p>
                        <p className="text-xs text-neutral-500">{loan.student?.email}</p>
                      </td>
                      <td className="whitespace-nowrap text-xs tabular-nums text-neutral-500">
                        {formatDate(loan.issueDate)}
                      </td>
                      <td
                        className={cn(
                          "whitespace-nowrap text-xs tabular-nums",
                          overdue && status === "ACTIVE"
                            ? "font-medium text-rose-600"
                            : "text-neutral-700",
                        )}
                      >
                        {formatDate(loan.dueDate)}
                      </td>
                      <td>
                        {status === "ACTIVE" ? (
                          <div className="flex items-center gap-2">
                            <StatusBadge status={overdue ? "OVERDUE" : "ACTIVE"} />
                            {overdue ? (
                              <span className="text-xs font-medium text-rose-600 tabular-nums">
                                {loan.overdueDays}d
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="whitespace-nowrap text-xs tabular-nums text-neutral-700">
                            {formatDate(loan.returnDate)}
                          </span>
                        )}
                      </td>
                      <td className="text-right tabular-nums">
                        {loan.fineAmount > 0 ? (
                          <div>
                            <p className="font-medium text-rose-600">
                              {formatCurrency(loan.fineAmount)}
                            </p>
                            <p className="text-[11px] text-neutral-400">
                              {loan.fineIsEstimated ? "est." : "recorded"}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-neutral-400">—</span>
                        )}
                      </td>
                      {status === "ACTIVE" ? (
                        <td>
                          <div className="flex justify-end">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setReturnTarget(loan)}
                            >
                              Return
                            </Button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination meta={result.meta} onChange={setPage} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        onConfirm={handleReturn}
        title="Record return"
        confirmLabel="Record return"
        loading={returning}
        description={
          returnTarget
            ? `Mark “${returnTarget.book?.title}” (Copy #${returnTarget.copy?.copyNumber}) as returned?${
                returnTarget.overdueDays > 0
                  ? ` Overdue by ${returnTarget.overdueDays} day${returnTarget.overdueDays === 1 ? "" : "s"} — a fine of ${formatCurrency(returnTarget.fineAmount)} will be recorded.`
                  : " No fine applies."
              }`
            : ""
        }
      />
    </div>
  );
}
