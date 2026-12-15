import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { History } from "lucide-react";
import { listLoans } from "../../api/loans.js";
import { Alert } from "../../components/ui/Alert.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { PageHeader } from "../../components/ui/PageHeader.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { PageLoader } from "../../components/ui/Spinner.jsx";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../lib/format.js";
import { buttonClasses } from "../../lib/button-styles.js";

export function HistoryPage() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    listLoans(
      { status: "RETURNED", page, limit: 15 },
      { signal: controller.signal },
    )
      .then(setResult)
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(getApiErrorMessage(requestError, "Unable to load your history."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [page]);

  return (
    <div>
      <PageHeader
        title="History"
        actions={
          <Link to="/student/catalog" className={buttonClasses({ variant: "outline" })}>
            Browse catalog
          </Link>
        }
      />

      {error ? (
        <Alert variant="error" title="History unavailable">
          {error}
        </Alert>
      ) : loading ? (
        <PageLoader label="Loading history" />
      ) : result.data.length === 0 ? (
        <EmptyState
          icon={History}
          title="No returned books yet"
          description="Completed loans and any recorded fines appear here."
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
                  <th>Copy</th>
                  <th>Issued</th>
                  <th>Due</th>
                  <th>Returned</th>
                  <th className="text-right">Fine</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((loan) => (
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
                    <td className="whitespace-nowrap text-xs tabular-nums text-neutral-500">
                      {formatDate(loan.dueDate)}
                    </td>
                    <td className="whitespace-nowrap text-xs tabular-nums text-neutral-700">
                      {formatDate(loan.returnDate)}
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
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={result.meta} onChange={setPage} />
        </div>
      )}
    </div>
  );
}
