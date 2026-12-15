import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthLayout } from "./layouts/AuthLayout.jsx";
import { LibrarianLayout } from "./layouts/LibrarianLayout.jsx";
import { StudentLayout } from "./layouts/StudentLayout.jsx";
import { LoginPage } from "./pages/auth/LoginPage.jsx";
import { RegisterPage } from "./pages/auth/RegisterPage.jsx";
import { BookDetailsPage } from "./pages/student/BookDetailsPage.jsx";
import { CatalogPage } from "./pages/student/CatalogPage.jsx";
import { HistoryPage } from "./pages/student/HistoryPage.jsx";
import { MyLoansPage } from "./pages/student/MyLoansPage.jsx";
import { MyRequestsPage } from "./pages/student/MyRequestsPage.jsx";
import { StudentDashboardPage } from "./pages/student/StudentDashboardPage.jsx";
import { LibrarianDashboardPage } from "./pages/librarian/LibrarianDashboardPage.jsx";
import { LoansPage } from "./pages/librarian/LoansPage.jsx";
import { ManageBooksPage } from "./pages/librarian/ManageBooksPage.jsx";
import { OverduePage } from "./pages/librarian/OverduePage.jsx";
import { RequestsPage } from "./pages/librarian/RequestsPage.jsx";
import { StudentDetailsPage } from "./pages/librarian/StudentDetailsPage.jsx";
import { StudentsPage } from "./pages/librarian/StudentsPage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";
import {
  ProtectedRoute,
  PublicOnlyRoute,
  RootRedirect,
} from "./routes/ProtectedRoute.jsx";

function ScrollToTop() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        <Route element={<PublicOnlyRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["STUDENT"]} />}>
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboardPage />} />
            <Route path="catalog" element={<CatalogPage />} />
            <Route path="books/:id" element={<BookDetailsPage />} />
            <Route path="requests" element={<MyRequestsPage />} />
            <Route path="borrowed" element={<MyLoansPage />} />
            <Route path="history" element={<HistoryPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["LIBRARIAN"]} />}>
          <Route path="/librarian" element={<LibrarianLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<LibrarianDashboardPage />} />
            <Route path="books" element={<ManageBooksPage />} />
            <Route path="requests" element={<RequestsPage />} />
            <Route path="loans" element={<LoansPage />} />
            <Route path="overdue" element={<OverduePage />} />
            <Route path="students" element={<StudentsPage />} />
            <Route path="students/:id" element={<StudentDetailsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
