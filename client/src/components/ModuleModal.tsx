import { useEffect, useRef } from "react";
import { installCommand } from "../installCommand";
import { CATEGORY_LABELS, KIND_LABELS, PLAN_LABELS, PLATFORM_LABELS } from "../labels";
import type { Module } from "../types/module";

interface ModuleModalProps {
  module: Module;
  onClose: () => void;
}

export function ModuleModal({ module, onClose }: ModuleModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // The page shows the dialog while it is mounted; closing in cleanup keeps StrictMode's double run safe
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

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
        <button className="button" type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}
