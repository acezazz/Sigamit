"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { WorkspaceIcon } from "./workspace-icon";

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        try {
          dialog.showModal();
        } catch {
          // Ignore if dialog is detached or already open.
        }
      }
    } else if (dialog.open) {
      dialog.close();
      returnFocusRef.current?.focus();
      returnFocusRef.current = null;
    }
  }, [open]);

  function handleBackdropClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (event.target === ref.current) {
      onClose();
    }
  }

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
    >
      {open && (
        <div className="drawer-inner" onClick={(e) => e.stopPropagation()}>
          <div className="drawer-header">
            <div>
              <h2 id={titleId}>{title}</h2>
              {subtitle && <p className="drawer-subtitle">{subtitle}</p>}
            </div>
            <button type="button" className="drawer-close" aria-label="Close panel" onClick={onClose}>
              <WorkspaceIcon name="close" size={18} />
            </button>
          </div>
          <div className="drawer-body">{children}</div>
        </div>
      )}
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        try {
          dialog.showModal();
        } catch {
          // Ignore if dialog is detached or already open.
        }
      }
    } else if (dialog.open) {
      dialog.close();
      returnFocusRef.current?.focus();
      returnFocusRef.current = null;
    }
  }, [open]);

  function handleBackdropClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (event.target === ref.current) {
      onClose();
    }
  }

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
    >
      {open && (
        <div className="modal-inner" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="drawer-close" aria-label="Close dialog" onClick={onClose}>
              <WorkspaceIcon name="close" size={18} />
            </button>
          </div>
          <p id={descId} className="modal-desc">
            {description}
          </p>
          {children}
        </div>
      )}
    </dialog>
  );
}
