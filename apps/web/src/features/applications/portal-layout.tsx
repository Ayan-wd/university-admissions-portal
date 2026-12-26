"use client";
import Skeleton from "./skeleton";
import { useState } from "react";
import Link from "next/link";
import Brand from "../../components/brand";
import { api, useResource, failure } from "../../lib/api";
export default function PortalLayout({
  admin = false,
  children,
}: {
  admin?: boolean;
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
          <Skeleton />
        )}
      </main>
    );
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between gap-4">
          <Link href={admin ? "/admin/applications" : "/agent/applications"}>
            <Brand admin={admin} />
          </Link>
          <div className="flex items-center gap-5">
            <span className="hidden sm:block">{data.name}</span>
            <button
              disabled={loggingOut}
              onClick={async () => {
                setLoggingOut(true);
                try {
                  await api("auth/logout", "POST");
                  window.location.replace(
                    admin ? "/admin/login?logout=1" : "/agent/login?logout=1",
                  );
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
        {data.role === (admin ? "ADMIN" : "AGENT") ? (
          children
        ) : (
          <p role="alert">
            Please sign out and use an {admin ? "admin" : "agent"} account.
          </p>
        )}
      </main>
    </>
  );
}
