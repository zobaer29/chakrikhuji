"use client";

import { useEffect, useRef } from "react";

export function SeekerHeader({
  eyebrow = "Job seeker workspace",
  title,
  description,
  actions,
  badge = "Frontend preview · Interactive demo data",
}) {
  return (
    <header className="mb-8 flex flex-col gap-5 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
            {eyebrow}
          </p>
          {badge && (
            <span className="inline-flex items-center rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted">
              {badge}
            </span>
          )}
        </div>
        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-ink sm:text-3xl lg:text-[2.15rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {actions}
        </div>
      )}
    </header>
  );
}

const TONE_MAP = {
  brand: "border-brand/30 bg-brand/10 text-brand",
  orange: "border-orange/35 bg-orange/10 text-orange",
  neutral: "border-line bg-paper text-muted",
  ink: "border-soft-line bg-surface text-ink",
};

export function StatusBadge({ tone = "neutral", children, className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${TONE_MAP[tone] ?? TONE_MAP.neutral} ${className}`}
    >
      {children}
    </span>
  );
}

export function KpiCard({ label, value, hint, tone = "brand", footer }) {
  const accentText =
    tone === "orange" ? "text-orange" : tone === "ink" ? "text-ink" : "text-brand";
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 shadow-xs transition-colors hover:border-soft-line">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
          {label}
        </p>
        <p className={`mt-2.5 text-3xl font-bold tracking-tight ${accentText}`}>
          {value}
        </p>
        {hint && <p className="mt-1.5 text-xs leading-5 text-muted">{hint}</p>}
      </div>
      {footer && <div className="mt-4 border-t border-line pt-3">{footer}</div>}
    </div>
  );
}

export function ModalDialog({
  open,
  onClose,
  titleId,
  title,
  subtitle,
  maxWidth = "max-w-2xl",
  children,
}) {
  const ref = useRef(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isOutside = (e, dialog) => {
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => onClose?.()}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutside(e, e.currentTarget);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutside(e, e.currentTarget)) {
          onClose?.();
        }
        pressedOutsideRef.current = false;
      }}
      className={`m-auto w-[min(calc(100%-24px),48rem)] ${maxWidth} max-h-[88dvh] overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl`}
    >
      <div className="flex max-h-[88dvh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div className="min-w-0">
            <h1 id={titleId} className="text-lg font-bold tracking-tight text-ink">
              {title}
            </h1>
            {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-paper text-lg text-ink transition-colors hover:border-brand hover:text-brand"
          >
            ×
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </dialog>
  );
}

export function ToastNotice({ message, tone = "brand" }) {
  if (!message) return null;
  const styles =
    tone === "orange"
      ? "border-orange/40 bg-orange/10 text-orange"
      : "border-brand/35 bg-brand/10 text-brand";
  return (
    <div
      role="status"
      aria-live="polite"
      className={`mb-5 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${styles}`}
    >
      <span aria-hidden="true">{tone === "orange" ? "!" : "✓"}</span>
      <span>{message}</span>
    </div>
  );
}
