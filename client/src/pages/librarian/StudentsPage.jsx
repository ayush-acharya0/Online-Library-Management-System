import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Search, Users, X } from "lucide-react";
import { listStudents } from "../../api/students.js";
import { Alert } from "../../components/ui/Alert.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { PageHeader } from "../../components/ui/PageHeader.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { PageLoader } from "../../components/ui/Spinner.jsx";
import { UserAvatar } from "../../components/layout/UserAvatar.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { formatDate, getApiErrorMessage } from "../../lib/format.js";

export function StudentsPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    listStudents(
      {
        search: debouncedSearch.trim() || undefined,
        page,
        limit: 15,
      },
      { signal: controller.signal },
    )
      .then(setResult)
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(getApiErrorMessage(requestError, "Unable to load student records."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedSearch, page]);

  return (
    <div>
      <PageHeader title="Students" />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          placeholder="Search by name or email"
          icon={Search}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          wrapperClassName="w-full sm:max-w-sm"
          rightElement={
            search ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null
          }
        />
        <p className="text-xs text-neutral-500 tabular-nums">
          {result.meta?.total ?? 0} registered
        </p>
      </div>

      {error ? (
        <Alert variant="error" title="Students unavailable">
          {error}
        </Alert>
      ) : loading ? (
        <PageLoader label="Loading students" />
      ) : result.data.length === 0 ? (
        <EmptyState
          icon={Users}
          title={search ? "No students match your search" : "No registered students"}
          description={
            search
              ? "Try another name or email address."
              : "Students appear here after registering."
          }
          action={
            search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="text-xs font-medium text-neutral-900 underline underline-offset-4"
              >
                Clear search
              </button>
            ) : null
          }
        />
      ) : (
        <div className="table-shell">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Joined</th>
                  <th className="text-right">Active</th>
                  <th className="text-right">Pending</th>
                  <th className="text-right">Overdue</th>
                  <th className="text-right">Profile</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((student) => (
                  <tr key={student.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <UserAvatar user={student} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-neutral-900">
                            {student.name}
                          </p>
                          <p className="truncate text-xs text-neutral-500">
                            {student.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-xs tabular-nums text-neutral-500">
                      {formatDate(student.createdAt)}
                    </td>
                    <td className="text-right tabular-nums text-neutral-700">
                      {student.activeLoans}
                    </td>
                    <td className="text-right tabular-nums text-neutral-700">
                      {student.pendingRequests}
                    </td>
                    <td
                      className={
                        student.overdueLoans > 0
                          ? "text-right font-medium tabular-nums text-rose-600"
                          : "text-right tabular-nums text-neutral-500"
                      }
                    >
                      {student.overdueLoans}
                    </td>
                    <td>
                      <div className="flex justify-end">
                        <Link
                          to={`/librarian/students/${student.id}`}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
                        >
                          View
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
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
    </div>
  );
}
