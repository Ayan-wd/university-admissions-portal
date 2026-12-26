"use client";
import Arrow from "../../components/arrow";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { api, failure } from "../../lib/api";
import Brand from "../../components/brand";
import Campus from "./campus";

export default function AuthForm({
  admin = false,
  signup = false,
  notice,
}: {
  admin?: boolean;
  signup?: boolean;
  notice?: string;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [visible, setVisible] = useState(false);
  return (
    <main className="auth">
      <aside>
        <Brand admin={admin} />
        <div className="intro">
          <p className="eyebrow">Admissions office</p>
          <h2>
            Every application,
            <br />
            <em>in one place.</em>
          </h2>
        </div>
        <Campus />
      </aside>
      <section>
        <form
          method="post"
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const password = data.get("password");
            if (signup && password !== data.get("confirmation"))
              return setError("Passwords do not match.");
            setBusy(true);
            setError("");
            try {
              await api(
                admin
                  ? "auth/admin/login"
                  : "auth/agents/" + (signup ? "signup" : "login"),
                "POST",
                {
                  email: data.get("email"),
                  password,
                  ...(signup ? { name: data.get("name") } : {}),
                },
              );
              window.location.assign(
                signup
                  ? "/agent/login?registered=1"
                  : admin
                    ? "/admin/applications"
                    : "/agent/applications",
              );
            } catch (e) {
              setBusy(false);
              setError(failure(e).message);
            }
          }}
        >
          <p className="eyebrow">{admin ? "Admin" : "Agent"} portal</p>
          <h1>
            {signup
              ? "Create an account"
              : admin
                ? "Admin sign-in"
                : "Agent sign-in"}
          </h1>
          <p className="muted">
            {signup
              ? "Register to submit applications for your students."
              : admin
                ? "Sign in to review student applications."
                : "Sign in to manage your students’ applications."}
          </p>
          {notice && !error && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
          {signup && (
            <label>
              <span>Full name</span>
              <input name="name" autoComplete="name" required maxLength={120} />
            </label>
          )}
          <label>
            <span>Email address</span>
            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              autoComplete="username"
              maxLength={254}
              required
            />
          </label>
          <div>
            <label htmlFor="password">Password</label>
            <div className="relative">
              <input
                id="password"
                type={visible ? "text" : "password"}
                name="password"
                autoComplete={signup ? "new-password" : "current-password"}
                required
                minLength={signup ? 12 : 1}
                maxLength={256}
                className="pr-16"
              />
              <button
                type="button"
                className="show"
                onClick={() => setVisible(!visible)}
              >
                {visible ? "Hide" : "Show"}
              </button>
            </div>
            {signup && <small>Use at least 12 characters.</small>}
          </div>
          {signup && (
            <label>
              <span>Confirm password</span>
              <input
                type="password"
                name="confirmation"
                autoComplete="new-password"
                required
              />
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={!ready || busy}>
            {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}{" "}
            <Arrow />
          </button>
          {!admin && (
            <p className="text-center muted">
              {signup ? "Already registered? " : "New agent? "}
              <Link href={signup ? "/agent/login" : "/agent/signup"}>
                {signup ? "Sign in" : "Create an account"}
              </Link>
            </p>
          )}
          {!signup && (
            <Link
              className="text-center"
              href={admin ? "/agent/login" : "/admin/login"}
            >
              {admin ? "Agent sign-in" : "Admin sign-in"}
            </Link>
          )}
        </form>
      </section>
    </main>
  );
}
