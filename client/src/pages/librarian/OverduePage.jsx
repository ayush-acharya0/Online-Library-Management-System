import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlarmClock } from "lucide-react";
import { listOverdueLoans, returnLoan } from "../../api/loans.js";
import { Alert } from "../../components/ui/Alert.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { PageHeader } from "../../components/ui/PageHeader.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { PageLoader } from "../../components/ui/Spinner.jsx";
import { useToast } from "../../hooks/useToast.js";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../lib/format.js";
import { buttonClasses } from "../../lib/button-styles.js";

export function OverduePage() {
  const toast = useToast();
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

    listOverdueLoans({ page, limit: 15 }, { signal: controller.signal })
      .then(setResult)
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(getApiErrorMessage(requestError, "Unable to load overdue loans."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [page, refreshKey]);

  const handleReturn = async () => {
    if (!returnTarget) return;
    setReturning(true);
    try {
      const returned = await returnLoan(returnTarget.id);
      toast.success(
        returned.fineAmount > 0
          ? `Return recorded. Fine of ${formatCurrency(returned.fineAmount)} saved.`
          : "Return recorded.",
      );
      setReturnTarget(null);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      toast.error(getApiErrorMessage(requestError, "Unable to record this return."));
    } finally {
      setReturning(false);
    }
  };

  const totalEstimated = result.data.reduce((sum, loan) => sum + loan.fineAmount, 0);

  return (
    <div>
      <PageHeader
        title="Overdue"
        actions={
          <Link to="/librarian/loans" className={buttonClasses({ variant: "outline" })}>
            All loans
          </Link>
        }
      />

      {error ? (
        <Alert variant="error" title="Overdue list unavailable">
          {error}
        </Alert>
      ) : loading ? (
        <PageLoader label="Checking overdue loans" />
      ) : result.data.length === 0 ? (
        <EmptyState
          icon={AlarmClock}
          title="No overdue loans"
          description="All active loans are within their due dates."
          action={
            <Link to="/librarian/loans" className={buttonClasses({ size: "sm", variant: "outline" })}>
              View active loans
            </Link>
          }
        />
      ) : (
        <>
          <Alert variant="warning" className="mb-4">
            <span className="tabular-nums">
              {result.meta.total} overdue loan{result.meta.total === 1 ? "" : "s"} ·{" "}
              estimated fines on this page:{" "}
              <strong className="font-semibold">{formatCurrency(totalEstimated)}</strong>
            </span>
          </Alert>

          <div className="table-shell">
            <div className="table-scroll">
              <table className="data-table min-w-[850px]">
                <thead>
                  <tr>
                    <th>Book</th>
                    <th>Student</th>
                    <th>Due date</th>
                    <th className="text-right">Overdue</th>
                    <th className="text-right">Est. fine</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.map((loan) => (
                    <tr key={loan.id}>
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
                      <td className="whitespace-nowrap text-xs font-medium tabular-nums text-rose-600">
                        {formatDate(loan.dueDate)}
                      </td>
                      <td className="text-right text-xs font-medium tabular-nums text-rose-600">
                        {loan.overdueDays}d
                      </td>
                      <td className="text-right font-medium tabular-nums text-rose-600">
                        {formatCurrency(loan.fineAmount)}
                      </td>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={result.meta} onChange={setPage} />
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        onConfirm={handleReturn}
        title="Record overdue return"
        confirmLabel="Record return"
        loading={returning}
        description={
          returnTarget
            ? `“${returnTarget.book?.title}” (Copy #${returnTarget.copy?.copyNumber}) is ${returnTarget.overdueDays} day${returnTarget.overdueDays === 1 ? "" : "s"} overdue. Returning now records a fine of ${formatCurrency(returnTarget.fineAmount)}.`
            : ""
        }
      />
    </div>
  );
}
