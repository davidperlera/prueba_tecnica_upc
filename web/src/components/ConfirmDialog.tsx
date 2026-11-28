"use client";

import { useEffect, useRef } from "react";
import { Icon } from "./Icon";
import styles from "./ConfirmDialog.module.css";

interface Props {
  open: boolean;
  title: string;
  children: React.ReactNode;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Diálogo de confirmación accesible con <dialog> nativo (HU-02 #8: se pide confirmación). */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = "Eliminar",
  busy = false,
  onConfirm,
  onCancel,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      onClick={(e) => {
        // Clic en el fondo (fuera del contenido) = cancelar.
        if (e.target === ref.current && !busy) onCancel();
      }}
    >
      <div className={styles.content}>
        <div className={styles.icon}>
          <Icon name="alert" size={20} />
        </div>
        <div>
          <h2 className={styles.title}>{title}</h2>
          <div className={styles.body}>{children}</div>
        </div>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          disabled={busy}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={onConfirm}
          disabled={busy}
          autoFocus
        >
          {busy ? "Eliminando…" : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
