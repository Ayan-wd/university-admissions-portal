"use client";
import { useState } from "react";
import Link from "next/link";
import Brand from "../../../components/brand";
import { api, useResource, failure } from "../../../lib/api";
export default function AgentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data, error } = useResource<{ name: string; role: string }>(
    "auth/me",
  );
  const [loggingOut, setLoggingOut] = useState(false);
  const [message, setMessage] = useState("");
  if (!data)
    return (
      <main className="wrap">
        {error ? (
          <p role="alert">
            {error.message} <a href="">Retry</a>
          </p>
        ) : (
          <p role="status">Checking session…</p>
        )}
      </main>
    );
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between gap-4">
          <Link href="/agent/applications">
            <Brand />
          </Link>
          <div className="flex items-center gap-5">
            <span className="hidden sm:block">{data.name}</span>
            <button
              disabled={loggingOut}
              onClick={async () => {
                setLoggingOut(true);
                try {
                  await api("auth/logout", "POST");
                  window.location.replace("/agent/login?logout=1");
                } catch (e) {
                  setMessage(failure(e).message);
                  setLoggingOut(false);
                }
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {message && <p role="alert">{message}</p>}
        {data.role === "AGENT" ? (
          children
        ) : (
          <p role="alert">Please sign out and use an agent account.</p>
        )}
      </main>
    </>
  );
}
