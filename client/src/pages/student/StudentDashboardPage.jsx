import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen } from "lucide-react";
import { getStudentDashboard } from "../../api/dashboard.js";
import { Alert } from "../../components/ui/Alert.jsx";
import { Card, CardHeader } from "../../components/ui/Card.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { PageHeader } from "../../components/ui/PageHeader.jsx";
import { PageLoader } from "../../components/ui/Spinner.jsx";
import { StatCard } from "../../components/ui/StatCard.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../lib/format.js";
import { buttonClasses } from "../../lib/button-styles.js";

export function StudentDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    getStudentDashboard({ signal: controller.signal })
      .then(setData)
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(getApiErrorMessage(requestError, "Unable to load your dashboard."));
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

  const firstName = user?.name?.split(" ")[0] || "Reader";

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${firstName}`}
        actions={
          <Link to="/student/catalog" className={buttonClasses()}>
            Browse catalog
          </Link>
        }
      />

      <div className="grid divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <StatCard
          label="Currently borrowed"
          value={data.summary.activeLoans}
          to="/student/borrowed"
        />
        <StatCard
          label="Pending requests"
          value={data.summary.pendingRequests}
          to="/student/requests"
        />
        <StatCard
          label="Overdue"
          value={data.summary.overdueLoans}
          tone={data.summary.overdueLoans > 0 ? "rose" : "neutral"}
          to="/student/borrowed"
        />
      </div>

      {data.overdueLoans.length > 0 ? (
        <Alert variant="warning" title="Overdue books" className="mt-5">
          <div className="mt-1 space-y-1">
            {data.overdueLoans.map((loan) => (
              <p key={loan.id} className="tabular-nums">
                <span className="font-medium">{loan.book?.title}</span> was due{" "}
                {formatDate(loan.dueDate)} ({loan.overdueDays} day
                {loan.overdueDays === 1 ? "" : "s"} overdue · estimated fine{" "}
                {formatCurrency(loan.fineAmount)}).
              </p>
            ))}
          </div>
        </Alert>
      ) : null}

      <Card className="mt-6">
        <CardHeader
          title="Recent loans"
          action={
            <Link
              to="/student/history"
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-neutral-900"
            >
              History
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        {data.recentLoans.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={BookOpen}
              title="No loans yet"
              description="Books you borrow will appear here with their due dates."
              action={
                <Link to="/student/catalog" className={buttonClasses({ size: "sm", variant: "outline" })}>
                  Browse catalog
                </Link>
              }
              className="py-10"
            />
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {data.recentLoans.map((loan) => (
              <div
                key={loan.id}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-neutral-900">
                    {loan.book?.title}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {loan.book?.author}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-left text-xs tabular-nums sm:text-right">
                    <p className="text-neutral-600">
                      {loan.status === "ACTIVE"
                        ? `Due ${formatDate(loan.dueDate)}`
                        : `Returned ${formatDate(loan.returnDate)}`}
                    </p>
                    {loan.status === "ACTIVE" && loan.overdueDays > 0 ? (
                      <p className="mt-0.5 font-medium text-rose-600">
                        {formatCurrency(loan.fineAmount)} est. fine
                      </p>
                    ) : null}
                  </div>
                  <StatusBadge status={loan.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
