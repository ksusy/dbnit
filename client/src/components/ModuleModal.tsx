import { useEffect, useRef, useState } from "react";
import { deleteModule, isAuthError, SESSION_ERROR_TEXT } from "../api";
import { installCommand } from "../installCommand";
import { CATEGORY_LABELS, KIND_LABELS, PLAN_LABELS, PLATFORM_LABELS } from "../labels";
import type { Module } from "../types/module";
import { ModuleForm } from "./ModuleForm";

const DELETE_ERROR_TEXT = "Could not delete the module. Check your connection and try again.";

type Mode = "view" | "edit" | "confirm";

interface ModuleModalProps {
  module: Module;
  // Edit and Delete show only for an admin signed in to the API
  writable: boolean;
  onClose: () => void;
  onEdited: () => void;
  onDeleted: () => void;
}

export function ModuleModal({ module, writable, onClose, onEdited, onDeleted }: ModuleModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<Mode>("view");
  const previousMode = useRef<Mode>("view");
  const [deleteError, setDeleteError] = useState("");
  const [busy, setBusy] = useState(false);

  // The page shows the dialog while it is mounted; closing in cleanup keeps StrictMode's double run safe
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // The button that was pressed disappears with its mode, so focus goes to a sensible neighbour
  useEffect(() => {
    if (mode === "confirm") {
      cancelRef.current?.focus();
    } else if (mode === "view" && previousMode.current !== "view") {
      editRef.current?.focus();
    }
    previousMode.current = mode;
  }, [mode]);

  async function confirmDelete(): Promise<void> {
    setBusy(true);
    try {
      await deleteModule(module.slug);
      onDeleted();
    } catch (error) {
      console.error(error);
      setDeleteError(isAuthError(error) ? SESSION_ERROR_TEXT : DELETE_ERROR_TEXT);
      setBusy(false);
    }
  }

  return (
    <dialog
      className="dialog"
      aria-labelledby="dialog-title"
      ref={dialogRef}
      // Esc: the route decides how to close, so the browser must not close it by itself
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // padding 0 on the dialog: a click on the backdrop hits the dialog itself
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <header className="card__header">
        <h2 className="card__title" id="dialog-title">
          {module.slug}
        </h2>
        <span className="card__kind">{KIND_LABELS[module.kind]}</span>
      </header>
      <div className="dialog__content">
        {mode === "edit" ? (
          <ModuleForm module={module} onSaved={onEdited} onCancel={() => setMode("view")} />
        ) : (
          <>
            <p className="dialog__text">{module.description}</p>
            <dl className="dialog__details">
              <dt className="dialog__term">Category</dt>
              <dd className="dialog__value dialog__category">{CATEGORY_LABELS[module.category]}</dd>
              <dt className="dialog__term">Plan</dt>
              <dd className="dialog__value dialog__plan">{PLAN_LABELS[module.plan]}</dd>
              <dt className="dialog__term">Platforms</dt>
              <dd className="dialog__value dialog__platforms">
                {module.platforms.map((platform) => PLATFORM_LABELS[platform]).join(", ")}
              </dd>
            </dl>
            <code className="command dialog__command">{installCommand([module.slug])}</code>
            {mode === "confirm" && (
              <>
                <p className="status" role="alert">
                  {deleteError || "Delete " + module.slug + "? This cannot be undone."}
                </p>
                <div className="button-row">
                  <button className="button" type="button" disabled={busy} onClick={confirmDelete}>
                    Delete for good
                  </button>
                  <button
                    className="button"
                    type="button"
                    ref={cancelRef}
                    disabled={busy}
                    onClick={() => {
                      // The next Delete must ask again, not show this attempt's error
                      setDeleteError("");
                      setMode("view");
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
            {mode === "view" && (
              <div className="button-row">
                {writable && (
                  <>
                    <button
                      className="button"
                      type="button"
                      ref={editRef}
                      onClick={() => setMode("edit")}
                    >
                      Edit
                    </button>
                    <button className="button" type="button" onClick={() => setMode("confirm")}>
                      Delete
                    </button>
                  </>
                )}
                <button className="button" type="button" onClick={onClose}>
                  Close
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
