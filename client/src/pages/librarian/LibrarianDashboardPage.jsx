import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getLibrarianDashboard } from "../../api/dashboard.js";
import { listBorrowRequests } from "../../api/borrowRequests.js";
import { listOverdueLoans } from "../../api/loans.js";
import { Alert } from "../../components/ui/Alert.jsx";
import { Card, CardHeader } from "../../components/ui/Card.jsx";
import { PageHeader } from "../../components/ui/PageHeader.jsx";
import { PageLoader } from "../../components/ui/Spinner.jsx";
import { StatCard } from "../../components/ui/StatCard.jsx";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../lib/format.js";
import { buttonClasses } from "../../lib/button-styles.js";

export function LibrarianDashboardPage() {
  const [data, setData] = useState(null);
  const [pendingList, setPendingList] = useState([]);
  const [overdueList, setOverdueList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      getLibrarianDashboard({ signal: controller.signal }),
      listBorrowRequests({ status: "PENDING", page: 1, limit: 5 }, { signal: controller.signal }),
      listOverdueLoans({ page: 1, limit: 5 }, { signal: controller.signal }),
    ])
      .then(([summary, requests, overdue]) => {
        setData(summary);
        setPendingList(requests.data);
        setOverdueList(overdue.data);
      })
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(getApiErrorMessage(requestError, "Unable to load the dashboard."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  if (loading) return <PageLoader label="Loading dashboard" />;

  if (error) {
    return (
      <Alert variant="error" title="Dashboard unavailable">
        {error}
      </Alert>
    );
  }

  return (
    <div>
      <PageHeader
        title="Overview"
        actions={
          <Link to="/librarian/requests" className={buttonClasses()}>
            Review requests
          </Link>
        }
      />

      <div className="grid divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0 xl:grid-cols-6">
        <StatCard label="Titles" value={data.totalBooks} to="/librarian/books" />
        <StatCard label="Copies" value={data.totalCopies} to="/librarian/books" />
        <StatCard label="Available" value={data.availableCopies} to="/librarian/books" />
        <StatCard label="Borrowed" value={data.borrowedCopies} to="/librarian/loans" />
        <StatCard label="Pending" value={data.pendingRequests} to="/librarian/requests" />
        <StatCard
          label="Overdue"
          value={data.overdueLoans}
          tone={data.overdueLoans > 0 ? "rose" : "neutral"}
          to="/librarian/overdue"
        />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Pending requests"
            action={
              <Link
                to="/librarian/requests"
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-neutral-900"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {pendingList.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-neutral-500">
              No pending requests.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {pendingList.map((request) => (
                <div
                  key={request.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-neutral-900">
                      {request.book?.title}
                    </p>
                    <p className="truncate text-xs text-neutral-500">
                      {request.student?.name}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-neutral-400 tabular-nums">
                    {formatDate(request.requestDate)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Overdue loans"
            action={
              <Link
                to="/librarian/overdue"
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-neutral-900"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {overdueList.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-neutral-500">
              No overdue loans.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {overdueList.map((loan) => (
                <div
                  key={loan.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-neutral-900">
                      {loan.book?.title}
                    </p>
                    <p className="truncate text-xs text-neutral-500">
                      {loan.student?.name} · Copy #{loan.copy?.copyNumber}
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-xs tabular-nums">
                    <p className="font-medium text-rose-600">{loan.overdueDays}d late</p>
                    <p className="text-neutral-500">{formatCurrency(loan.fineAmount)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
