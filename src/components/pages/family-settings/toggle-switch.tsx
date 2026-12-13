"use client";

import { useId } from "react";

const track =
  "relative inline-flex h-11 min-w-[3.25rem] shrink-0 cursor-pointer items-center rounded-pill border border-rule bg-paper-2 p-1 transition-colors duration-240 ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:shadow-focus disabled:cursor-not-allowed disabled:opacity-70 aria-pressed:bg-neem-50";

export function ToggleSwitch({
  checked,
  onChange,
  disabled,
  locked,
  label,
  description,
  id: idProp,
}: {
  checked: boolean;
  onChange?: (next: boolean) => void;
  disabled?: boolean;
  locked?: boolean;
  label: string;
  description?: string;
  id?: string;
}) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const isDisabled = disabled || locked;

  return (
    <div className="flex min-w-0 items-start justify-between gap-4">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block cursor-pointer text-body font-bold text-ink">
          {label}
          {locked ? (
            <span className="ml-2 inline-flex min-h-6 items-center rounded-pill bg-paper-2 px-2 text-caption font-medium text-ink-3">
              Always on
            </span>
          ) : null}
        </label>
        {description ? <p className="mt-1 text-caption text-ink-3">{description}</p> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-readonly={locked || undefined}
        disabled={isDisabled}
        className={`${track} focus-visible:outline-none focus-visible:shadow-focus ${checked ? "border-neem/30 bg-neem-50" : ""}`}
        onClick={() => {
          if (!isDisabled && onChange) onChange(!checked);
        }}
      >
        <span
          className={`pointer-events-none block size-9 rounded-pill bg-sheet shadow-[0_1px_2px_rgb(28_24_19/0.12)] transition-transform duration-240 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
          aria-hidden
        />
        <span className="sr-only">{label}</span>
      </button>
    </div>
  );
}