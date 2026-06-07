import { type FormEvent, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/use-auth";

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      await login(username, password);
      navigate("/", { replace: true });
    } catch {
      setError("Invalid username or password");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-xl text-white">
            ⬡
          </div>
          <h1 className="font-mono text-lg font-bold tracking-wide">OPSCENTER</h1>
          <p className="text-xs uppercase tracking-wider text-faint">Incident Monitoring</p>
        </div>
        <form onSubmit={onSubmit} className="card space-y-4">
          <div>
            <label className="mb-1 block text-xs text-muted" htmlFor="username">
              Username
            </label>
            <input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input w-full"
              autoComplete="username"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input w-full"
              autoComplete="current-password"
            />
          </div>
          {error && <p className="text-xs text-critical">{error}</p>}
          <button type="submit" disabled={pending} className="btn-primary w-full">
            {pending ? "Signing in…" : "Sign in"}
          </button>
          <div className="space-y-1 text-center text-xs text-faint">
            <p className="uppercase tracking-wider">Demo accounts</p>
            <p>
              <span className="font-mono">admin / admin123</span>{" "}
              <span className="text-muted">(ADMIN)</span>
            </p>
            <p>
              <span className="font-mono">viewer / viewer123</span>{" "}
              <span className="text-muted">(VIEWER)</span>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
