"use client";
import { SessionReady } from "./portal-layout";
import { useContext } from "react";
import Skeleton from "./skeleton";
import { useRouter } from "next/navigation";
import Arrow from "../../components/arrow";
import Link from "next/link";
import { useResource } from "../../lib/api";
import Review from "./review";
import { applicationsPath, type Catalog, type Application } from "./model";
import ApplicationForm from "./form";
import Status from "./status";

export default function ApplicationScreen({
  id,
  admin = false,
  edit = false,
  notice,
}: {
  id?: string;
  admin?: boolean;
  edit?: boolean;
  notice?: string;
}) {
  const router = useRouter();
  const base = applicationsPath(admin);
  const catalog = useResource<Catalog>("catalog");
  const item = useResource<Application>(
    id ? "applications/" + encodeURIComponent(id) : "",
  );
  if (!useContext(SessionReady)) return <Skeleton />;
  const error = catalog.error ?? item.error;
  const row = item.data;
  const back = edit ? base + "/" + id : base;
  const link = (
    <Link className="back" href={back}>
      <Arrow back />{" "}
      {edit
        ? "Application details"
        : admin
          ? "All applications"
          : "My applications"}
    </Link>
  );
  if (error)
    return (
      <>
        {link}
        <p role="alert">
          {error.message}{" "}
          <button onClick={() => window.location.reload()}>Retry</button>
        </p>
      </>
    );
  if (!catalog.data || (id && !row))
    return (
      <>
        {link}
        <Skeleton />
      </>
    );
  if (!row || edit)
    return (
      <>
        {link}
        <h1>{edit ? "Edit application" : "New application"}</h1>
        <ApplicationForm
          initial={row}
          catalog={catalog.data}
          cancelHref={back}
          onSaved={(saved) =>
            router.replace(
              base + "/" + saved.id + "?saved=" + (edit ? "edited" : "created"),
            )
          }
        />
      </>
    );
  const fields = {
    "Student email": row.email,
    Phone: row.phone,
    "Date of birth": row.dateOfBirth,
    Program: catalog.data.programs.find((p) => p.id === row.programId)?.name,
    Intake: catalog.data.intakes.find((p) => p.id === row.intakeId)?.name,
    "Previous qualification": row.previousQualification,
    Notes: row.notes,
    "Last updated": new Date(row.updatedAt).toLocaleString("en-GB"),
  };
  return (
    <>
      {link}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <div className="bar">
        <div>
          <h1>
            {row.firstName} {row.lastName}
          </h1>
          <Status value={row.status} />
        </div>
        <Link className="primary" href={base + "/" + id + "/edit"}>
          Edit application
        </Link>
      </div>
      {admin && <Review row={row} />}
      <section className="panel sheet">
        <h2>Application details</h2>
        <dl className="fields">
          {Object.entries(fields).map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
