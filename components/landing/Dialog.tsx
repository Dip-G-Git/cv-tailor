"use client";

import { useRef, type ReactNode } from "react";

/** A button that opens a modal with a title and content. Closes on Escape, the close button or a backdrop click. */
export function Dialog({
  label,
  title,
  children,
  wide = false,
  variant = "pill",
}: {
  label: string;
  title: string;
  children: ReactNode;
  wide?: boolean;
  variant?: "pill" | "link";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const triggerClass =
    variant === "link"
      ? "text-[15px] font-medium text-slate-600 transition-colors hover:text-blue-700"
      : "rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-blue-600 hover:text-blue-700";
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className={triggerClass}>
        {label}
      </button>
      <dialog
        ref={ref}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className={`m-auto max-h-[85dvh] ${wide ? "w-[min(92vw,900px)]" : "w-[min(92vw,600px)]"} rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/40`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="rounded-full px-3 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Close
          </button>
        </div>
        <div className="max-h-[70dvh] overflow-y-auto p-6">{children}</div>
      </dialog>
    </>
  );
}
