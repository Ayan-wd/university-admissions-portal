"use client";
import Arrow from "../../components/arrow";
import Link from "next/link";
import { useState } from "react";
import { useResource } from "../../lib/api";
import { applicationsPath, statuses, type Row } from "./model";
import Status from "./status";

export default function Dashboard({
  admin = false,
  deleted = false,
}: {
  admin?: boolean;
  deleted?: boolean;
}) {
  const base = applicationsPath(admin);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, error } = useResource<{
    items: Row[];
    total: number;
    pageSize: number;
  }>(`applications?page=${page}` + (status ? "&status=" + status : ""));
  return (
    <>
      <div className="bar">
        <h1>{admin ? "All" : "My"} applications</h1>
        {!admin && (
          <Link className="primary" href={base + "/new"}>
            + New application
          </Link>
        )}
      </div>
      {deleted && (
        <p role="status" className="notice">
          Application deleted.
        </p>
      )}
      <section className="panel">
        <div className="bar">
          <label className="flex items-center gap-3">
            <span>Status</span>
            <select
              aria-label="Status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {Object.entries(statuses).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <span className="muted" role="status">
            {data &&
              data.total + " application" + (data.total === 1 ? "" : "s")}
          </span>
        </div>
        {error ? (
          <p role="alert">
            {error.message}{" "}
            <button onClick={() => window.location.reload()}>Retry</button>
          </p>
        ) : !data ? (
          <p role="status">Loading applications…</p>
        ) : !data.items.length ? (
          <div className="empty">
            <h2>
              {status ? "No matching applications" : "No applications yet"}
            </h2>
            {status ? (
              <button onClick={() => setStatus("")}>Clear filter</button>
            ) : (
              <p className="muted">
                {admin
                  ? "Submitted applications will appear here."
                  : "Select New application to submit your first student’s details."}
              </p>
            )}
          </div>
        ) : (
          <div className="rows">
            <div className="line headings" aria-hidden="true">
              <span>Student</span>
              <span>Program</span>
              <span>Intake</span>
              <span>Status</span>
              <span>Last updated</span>
            </div>
            {data.items.map((row) => (
              <Link key={row.id} className="line" href={base + "/" + row.id}>
                <strong>
                  {row.firstName} {row.lastName}
                  {admin && (
                    <small className="block font-normal">
                      Agent · {row.agent?.name}
                    </small>
                  )}
                </strong>
                <span>{row.program.name}</span>
                <span>{row.intake.name}</span>
                <Status value={row.status} />
                <span className="muted">
                  <span className="md:hidden">Updated </span>
                  {new Date(row.updatedAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                <Arrow />
              </Link>
            ))}
          </div>
        )}
        {data && (page > 1 || data.total > data.pageSize) && (
          <div className="bar pagination">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              <Arrow back /> Previous
            </button>{" "}
            Page {page}{" "}
            <button
              disabled={page * data.pageSize >= data.total}
              onClick={() => setPage(page + 1)}
            >
              Next <Arrow />
            </button>
          </div>
        )}
      </section>
    </>
  );
}
