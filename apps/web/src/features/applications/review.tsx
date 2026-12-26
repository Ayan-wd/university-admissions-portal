import { useRef, useState } from "react";
import { api, failure } from "../../lib/api";
import { applicationsPath, statuses, type Application } from "./model";

export default function Review({ row }: { row: Application }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState(row.status);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(remove: boolean) {
    setBusy(true);
    setMessage("");
    const path = "applications/" + row.id;
    try {
      if (remove) await api(path, "DELETE");
      else
        await api(path + "/status", "PATCH", { status, version: row.version });
      window.location.replace(
        applicationsPath(true) +
          (remove ? "?deleted=1" : "/" + row.id + "?saved=reviewed"),
      );
    } catch (error) {
      dialog.current?.close();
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
            onClick={() => submit(false)}
          >
            Update status
          </button>
        </div>
        <button
          className="primary danger"
          disabled={busy}
          onClick={() => dialog.current?.showModal()}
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
      <dialog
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
        <div className="actions">
          <button disabled={busy} onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button
            disabled={busy}
            className="primary danger"
            onClick={() => submit(true)}
          >
            {busy ? "Deleting…" : "Delete permanently"}
          </button>
        </div>
      </dialog>
    </section>
  );
}
