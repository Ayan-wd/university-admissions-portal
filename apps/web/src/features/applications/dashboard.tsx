"use client";
import { SessionReady } from "./portal-layout";

import Skeleton from "./skeleton";
import Pagination from "./pagination";
import Link from "next/link";
import { useState, useContext } from "react";
import { useResource } from "../../lib/api";
import { applicationsPath, statuses, type Row } from "./model";
import { DeleteDialog } from "./review";
import Status from "./status";

export default function Dashboard({
  admin = false,
  deleted = false,
}: {
  admin?: boolean;
  deleted?: boolean;
}) {
  const base = applicationsPath(admin);
  const [deleting, setDeleting] = useState<Row>();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, error } = useResource<{
    items: Row[];
    total: number;
    pageSize: number;
  }>(`applications?page=${page}` + (status ? "&status=" + status : ""));
  if (!useContext(SessionReady)) return <Skeleton list />;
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
          <div className={admin ? "admin-rows" : ""}>
            <Skeleton list />
          </div>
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
          <div className={admin ? "rows admin-rows" : "rows"}>
            <div className="line headings" aria-hidden="true">
              <span>Student</span>
              <span>Program</span>
              <span>Intake</span>
              <span>Status</span>
              <span>Last updated</span>
              <span>Actions</span>
            </div>
            {data.items.map((row) => (
              <div key={row.id} className="line">
                <Link prefetch={false} href={base + "/" + row.id}>
                  <strong>
                    {row.firstName} {row.lastName}
                    {admin && (
                      <small className="block font-normal">
                        Agent · {row.agent?.name}
                      </small>
                    )}
                  </strong>
                </Link>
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
                <div
                  className="row-actions"
                  role="group"
                  aria-label={
                    "Actions for " + row.firstName + " " + row.lastName
                  }
                >
                  <Link prefetch={false} href={base + "/" + row.id}>
                    View
                  </Link>
                  <Link prefetch={false} href={base + "/" + row.id + "/edit"}>
                    Edit
                  </Link>
                  {admin && (
                    <button onClick={() => setDeleting(row)}>Delete</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {data && (
          <Pagination
            page={page}
            pages={Math.ceil(data.total / data.pageSize)}
            onChange={setPage}
          />
        )}
      </section>
      {deleting && (
        <DeleteDialog row={deleting} close={() => setDeleting(undefined)} />
      )}
    </>
  );
}
