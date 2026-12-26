"use client";
import { useState } from "react";
import { api, ApiError, failure } from "../../lib/api";
import type { Application, Catalog } from "./model";

export default function ApplicationForm({
  initial,
  catalog,
  cancelHref,
  onSaved,
}: {
  initial?: Application;
  catalog: Catalog;
  cancelHref: string;
  onSaved: (item: Application) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError>();
  function field(name: string, label: string, control: React.ReactNode) {
    const message = error?.fields[name]?.[0];
    return (
      <div>
        <label htmlFor={name}>{label}</label>
        {control}
        {message && <small className="invalid">{message}</small>}
      </div>
    );
  }
  return (
    <form
      method="post"
      className="panel sheet"
      onSubmit={async (event) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget));
        setBusy(true);
        setError(undefined);
        try {
          const saved = await api<Application>(
            initial ? "applications/" + initial.id : "applications",
            initial ? "PATCH" : "POST",
            {
              ...values,
              programId: Number(values.programId),
              intakeId: Number(values.intakeId),
              version: initial?.version,
            },
          );
          onSaved(saved);
        } catch (e) {
          setError(failure(e));
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>
        <legend>Student details</legend>
        <div className="fields">
          {field(
            "firstName",
            "First name",
            <input
              id="firstName"
              name="firstName"
              required
              maxLength={100}
              defaultValue={initial?.firstName}
            />,
          )}
          {field(
            "lastName",
            "Last name",
            <input
              id="lastName"
              name="lastName"
              required
              maxLength={100}
              defaultValue={initial?.lastName}
            />,
          )}
          {field(
            "email",
            "Student email",
            <input
              type="email"
              id="email"
              name="email"
              required
              maxLength={254}
              defaultValue={initial?.email}
            />,
          )}
          {field(
            "phone",
            "Phone number",
            <input
              type="tel"
              required
              autoComplete="tel"
              id="phone"
              name="phone"
              maxLength={32}
              defaultValue={initial?.phone ?? ""}
            />,
          )}
          {field(
            "dateOfBirth",
            "Date of birth",
            <input
              type="date"
              id="dateOfBirth"
              name="dateOfBirth"
              max={new Date().toISOString().slice(0, 10)}
              required
              defaultValue={initial?.dateOfBirth}
            />,
          )}
        </div>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Study preferences</legend>
        <div className="fields">
          {field(
            "programId",
            "Program",
            <select
              required
              id="programId"
              name="programId"
              defaultValue={initial?.programId ?? ""}
            >
              <option value="">Select a program</option>
              {catalog.programs.map((p) => (
                <option value={p.id} key={p.id}>
                  {p.name}
                </option>
              ))}
            </select>,
          )}
          {field(
            "intakeId",
            "Intake",
            <select
              required
              id="intakeId"
              name="intakeId"
              defaultValue={initial?.intakeId ?? ""}
            >
              <option value="">Select an intake</option>
              {catalog.intakes.map((p) => (
                <option value={p.id} key={p.id}>
                  {p.name}
                </option>
              ))}
            </select>,
          )}
          <div className="col-span-full">
            {field(
              "previousQualification",
              "Previous qualification",
              <input
                id="previousQualification"
                name="previousQualification"
                required
                maxLength={200}
                defaultValue={initial?.previousQualification}
              />,
            )}
          </div>
          <div className="col-span-full">
            {field(
              "notes",
              "Notes (optional)",
              <textarea
                id="notes"
                name="notes"
                rows={4}
                maxLength={2000}
                defaultValue={initial?.notes ?? ""}
              />,
            )}
          </div>
        </div>
      </fieldset>
      {error && (
        <p role="alert">
          {error.message}{" "}
          {error.status === 409 && (
            <a href={cancelHref} target="_blank" rel="noopener">
              Review latest details in a new tab
            </a>
          )}
        </p>
      )}
      <div className="actions">
        <button
          type="button"
          disabled={busy}
          onClick={() => window.location.assign(cancelHref)}
        >
          Cancel
        </button>
        <button className="primary" disabled={busy}>
          {busy ? "Saving…" : initial ? "Save changes" : "Submit application"}
        </button>
      </div>
    </form>
  );
}
