import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookMarked } from "lucide-react";
import { listLoans } from "../../api/loans.js";
import { Alert } from "../../components/ui/Alert.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { PageHeader } from "../../components/ui/PageHeader.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { PageLoader } from "../../components/ui/Spinner.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../lib/format.js";
import { buttonClasses } from "../../lib/button-styles.js";

export function MyLoansPage() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    listLoans(
      { status: "ACTIVE", page, limit: 10 },
      { signal: controller.signal },
    )
      .then(setResult)
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(getApiErrorMessage(requestError, "Unable to load your borrowed books."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [page]);

  const totalOverdue = result.data.filter((loan) => loan.overdueDays > 0).length;

  return (
    <div>
      <PageHeader
        title="Borrowed"
        actions={
          <Link to="/student/catalog" className={buttonClasses({ variant: "outline" })}>
            Browse catalog
          </Link>
        }
      />

      {error ? (
        <Alert variant="error" title="Borrowed books unavailable">
          {error}
        </Alert>
      ) : loading ? (
        <PageLoader label="Loading borrowed books" />
      ) : result.data.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title="No active loans"
          description="You do not have any books checked out right now."
          action={
            <Link to="/student/catalog" className={buttonClasses({ size: "sm", variant: "outline" })}>
              Browse catalog
            </Link>
          }
        />
      ) : (
        <>
          {totalOverdue > 0 ? (
            <Alert
              variant="warning"
              className="mb-4"
              title={`${totalOverdue} overdue book${totalOverdue === 1 ? "" : "s"}`}
            >
              Fines are calculated when a book is returned at the library&apos;s daily rate.
            </Alert>
          ) : null}

          <div className="table-shell">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Book</th>
                    <th>Copy</th>
                    <th>Issued</th>
                    <th>Due</th>
                    <th>Status</th>
                    <th className="text-right">Est. fine</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.map((loan) => {
                    const overdue = loan.overdueDays > 0;
                    return (
                      <tr key={loan.id}>
                        <td>
                          <p className="font-medium text-neutral-900">{loan.book?.title}</p>
                          <p className="text-xs text-neutral-500">{loan.book?.author}</p>
                        </td>
                        <td className="font-mono text-xs text-neutral-500">
                          #{loan.copy?.copyNumber}
                        </td>
                        <td className="whitespace-nowrap text-xs tabular-nums text-neutral-500">
                          {formatDate(loan.issueDate)}
                        </td>
                        <td
                          className={
                            overdue
                              ? "whitespace-nowrap text-xs font-medium tabular-nums text-rose-600"
                              : "whitespace-nowrap text-xs tabular-nums text-neutral-700"
                          }
                        >
                          {formatDate(loan.dueDate)}
                        </td>
                        <td>
                          <StatusBadge status={overdue ? "OVERDUE" : "ACTIVE"} />
                          {overdue ? (
                            <span className="ml-2 text-xs font-medium text-rose-600 tabular-nums">
                              {loan.overdueDays}d late
                            </span>
                          ) : null}
                        </td>
                        <td className="text-right tabular-nums">
                          {loan.fineAmount > 0 ? (
                            <span className="font-medium text-rose-600">
                              {formatCurrency(loan.fineAmount)}
                            </span>
                          ) : (
                            <span className="text-xs text-neutral-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={result.meta} onChange={setPage} />
          </div>
        </>
      )}
    </div>
  );
}
