import { useState } from "react";
import { ClientResponseError } from "pocketbase";
import pb from "../../back-end/db";
import { errorMessage } from "../../services/errors";
import styles from "./AdminLogin.module.css";

const loginErrorMessage = (err: unknown): string => {
  if (err instanceof ClientResponseError && err.status === 400) {
    return "Incorrect email or password.";
  }
  return errorMessage(err, "Login failed. Please try again.");
};

// Logging in stores the session; useAdminSession (see App.tsx) then shows the dashboard.
export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const authData = await pb
        .collection("users")
        .authWithPassword(email, password);

      if (!authData.record.isAdmin) {
        pb.authStore.clear();
        setError("This account does not have admin access.");
      }
    } catch (err) {
      setError(loginErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <aside className={styles.hero}>
        <a className={styles.back} href="/">
          ← Back to site
        </a>
        <div>
          <p className={styles.heroTitle}>NDDU Flora</p>
          <p className={styles.heroText}>The campus plant repository of BioSoc.</p>
        </div>
      </aside>

      <main className={styles.panel}>
        <div className={styles.content}>
          <img className={styles.logo} src="/logo-biosoc.png" alt="BioSoc Logo" />
          <h1 className={styles.title}>Welcome back</h1>
          <p className={styles.subtitle}>Sign in to manage the plant records.</p>

          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className={styles.formGroup}>
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="password">Password</label>
              <div className={styles.passwordRow}>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  className={styles.toggle}
                  aria-controls="password"
                  aria-pressed={showPassword}
                  aria-label="Show password"
                  onClick={() => setShowPassword((shown) => !shown)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button type="submit" className={styles.submit} disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
