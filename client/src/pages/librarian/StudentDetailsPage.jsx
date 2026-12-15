import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { getStudent } from "../../api/students.js";
import { Alert } from "../../components/ui/Alert.jsx";
import { Card, CardHeader } from "../../components/ui/Card.jsx";
import { PageLoader } from "../../components/ui/Spinner.jsx";
import { StatCard } from "../../components/ui/StatCard.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { UserAvatar } from "../../components/layout/UserAvatar.jsx";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../lib/format.js";

export function StudentDetailsPage() {
  const { id } = useParams();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    getStudent(id, { signal: controller.signal })
      .then(setStudent)
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(getApiErrorMessage(requestError, "Unable to load this student."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  if (loading) return <PageLoader label="Loading student" />;

  if (error) {
    return (
      <div>
        <Link
          to="/librarian/students"
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Students
        </Link>
        <Alert variant="error" title="Student record unavailable">
          {error}
        </Alert>
      </div>
    );
  }

  return (
    <div>
      <Link
        to="/librarian/students"
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition hover:text-neutral-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Students
      </Link>

      <div className="mb-5 flex items-center gap-3.5">
        <UserAvatar user={student} className="h-10 w-10 text-sm" />
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
            {student.name}
          </h1>
          <p className="text-xs text-neutral-500">
            {student.email} · Joined {formatDate(student.createdAt)}
          </p>
        </div>
      </div>

      <div className="mb-6 grid divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white sm:grid-cols-5 sm:divide-x sm:divide-y-0">
        <StatCard label="Active loans" value={student.stats.activeLoans} />
        <StatCard label="Pending requests" value={student.stats.pendingRequests} />
        <StatCard
          label="Overdue"
          value={student.stats.overdueLoans}
          tone={student.stats.overdueLoans > 0 ? "rose" : "neutral"}
        />
        <StatCard label="Returned" value={student.stats.returnedLoans} />
        <StatCard
          label="Total fines"
          value={formatCurrency(student.stats.totalFineAmount)}
        />
      </div>

      <div className="space-y-5">
        <Card>
          <CardHeader title="Active loans" />
          {student.activeLoans.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-neutral-500">
              No active loans.
            </p>
          ) : (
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
                  {student.activeLoans.map((loan) => (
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
                          loan.overdueDays > 0
                            ? "whitespace-nowrap text-xs font-medium tabular-nums text-rose-600"
                            : "whitespace-nowrap text-xs tabular-nums text-neutral-700"
                        }
                      >
                        {formatDate(loan.dueDate)}
                      </td>
                      <td>
                        <StatusBadge status={loan.overdueDays > 0 ? "OVERDUE" : "ACTIVE"} />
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
          )}
        </Card>

        <Card>
          <CardHeader title="Pending requests" />
          {student.pendingRequests.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-neutral-500">
              No pending requests.
            </p>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Book</th>
                    <th>Requested</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {student.pendingRequests.map((request) => (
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Recent history" />
          {student.recentHistory.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-neutral-500">
              No returned books.
            </p>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Book</th>
                    <th>Issued</th>
                    <th>Due</th>
                    <th>Returned</th>
                    <th className="text-right">Fine</th>
                  </tr>
                </thead>
                <tbody>
                  {student.recentHistory.map((loan) => (
                    <tr key={loan.id}>
                      <td>
                        <p className="font-medium text-neutral-900">{loan.book?.title}</p>
                        <p className="font-mono text-xs text-neutral-500">
                          Copy #{loan.copy?.copyNumber}
                        </p>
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
          )}
        </Card>
      </div>
    </div>
  );
}
