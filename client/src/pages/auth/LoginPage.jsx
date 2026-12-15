import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { Alert } from "../../components/ui/Alert.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { ROLE_HOME } from "../../lib/constants.js";
import { getApiErrorMessage } from "../../lib/format.js";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({
    email: location.state?.email ?? "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setServerError("");
  };

  const validate = () => {
    const errors = {};
    if (!form.email.trim()) errors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (!form.password) errors.password = "Password is required.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setServerError("");
    try {
      const user = await login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      const fallback = ROLE_HOME[user.role] ?? "/";
      const from = location.state?.from?.pathname;
      const rolePrefix = user.role === "LIBRARIAN" ? "/librarian" : "/student";
      navigate(from?.startsWith(rolePrefix) ? from : fallback, { replace: true });
    } catch (error) {
      setServerError(getApiErrorMessage(error, "Unable to sign in."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-neutral-900">Sign in</h1>
        <p className="mt-1 text-xs text-neutral-500">
          Enter your email and password to continue.
        </p>
      </div>

      {location.state?.registered ? (
        <Alert variant="success" className="mb-4" title="Account created">
          You can now sign in with your email and password.
        </Alert>
      ) : null}

      {serverError ? (
        <Alert variant="error" className="mb-4">
          {serverError}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={updateField("email")}
          error={fieldErrors.email}
          disabled={loading}
        />
        <Input
          label="Password"
          type={showPassword ? "text" : "password"}
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={form.password}
          onChange={updateField("password")}
          error={fieldErrors.password}
          disabled={loading}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="rounded p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Sign in
        </Button>
      </form>

      <div className="mt-5 border-t border-neutral-100 pt-4 text-center text-xs text-neutral-500">
        No account?{" "}
        <Link
          to="/register"
          className="font-medium text-neutral-900 underline underline-offset-4"
        >
          Register as a student
        </Link>
      </div>
    </div>
  );
}
