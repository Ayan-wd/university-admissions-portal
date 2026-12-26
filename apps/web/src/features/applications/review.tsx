import { useRef, useState, useEffect } from "react";
import { api, failure } from "../../lib/api";
import { applicationsPath, statuses, type Application } from "./model";

export default function Review({ row }: { row: Application }) {
  const [deleting, setDeleting] = useState(false);
  const [status, setStatus] = useState(row.status);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit() {
    setBusy(true);
    setMessage("");
    const path = "applications/" + row.id;
    try {
      await api(path + "/status", "PATCH", { status, version: row.version });
      window.location.replace(
        applicationsPath(true) + "/" + row.id + "?saved=reviewed",
      );
    } catch (error) {
      setMessage(failure(error).message);
      setBusy(false);
    }
  }
  return (
    <section className="panel p-6" aria-label="Review actions">
      <div className="bar">
        <div className="flex flex-wrap items-end gap-3">
          <label htmlFor="review">
            Review status
            <select
              id="review"
              value={status}
              disabled={busy}
              onChange={(e) =>
                setStatus(e.target.value as Application["status"])
              }
            >
              {Object.entries(statuses).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button
            className="primary"
            disabled={busy || status === row.status}
            onClick={() => submit()}
          >
            Update status
          </button>
        </div>
        <button
          className="primary danger"
          disabled={busy}
          onClick={() => setDeleting(true)}
        >
          Delete application
        </button>
      </div>
      {busy && <p role="status">Saving…</p>}
      {message && (
        <p role="alert">
          {message}{" "}
          <button onClick={() => window.location.reload()}>Reload</button>
        </p>
      )}
      {deleting && <DeleteDialog row={row} close={() => setDeleting(false)} />}
    </section>
  );
}

export function DeleteDialog({
  row,
  close,
}: {
  row: Pick<Application, "id" | "firstName" | "lastName">;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  async function remove() {
    setBusy(true);
    try {
      await api("applications/" + row.id, "DELETE");
      window.location.replace(applicationsPath(true) + "?deleted=1");
    } catch (error) {
      setMessage(failure(error).message);
      setBusy(false);
    }
  }
  return (
    <dialog
      onClose={close}
      ref={dialog}
      aria-labelledby="delete-title"
      aria-describedby="delete-description"
      onCancel={(e) => {
        if (busy) e.preventDefault();
      }}
    >
      <h2 id="delete-title">Delete application?</h2>
      <p id="delete-description" className="mt-4">
        This permanently deletes the application for{" "}
        <strong>
          {row.firstName} {row.lastName}
        </strong>
        . You cannot undo this action.
      </p>
      {message && <p role="alert">{message}</p>}
      <div className="actions">
        <button disabled={busy} onClick={() => dialog.current?.close()}>
          Cancel
        </button>
        <button
          disabled={busy}
          className="primary danger"
          onClick={() => remove()}
        >
          {busy ? "Deleting…" : "Delete permanently"}
        </button>
      </div>
    </dialog>
  );
}
