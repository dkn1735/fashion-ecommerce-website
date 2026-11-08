import type { ComponentProps, ReactNode } from "react";
import { AlertCircle } from "lucide-react";

import { cn } from "@/lib/utils";

/*
 * Labelled admin form controls with a hint and a server error. Same look as
 * the sign-in form's fields; errors use weight, not colour, because `sale`
 * is reserved for prices.
 */

export const controlClass = cn(
  "w-full rounded-none border border-line-strong bg-white px-3 text-sm transition-colors placeholder:text-subtle hover:border-ink focus-visible:border-ink",
  "disabled:bg-surface disabled:text-muted read-only:bg-surface read-only:hover:border-line-strong",
  "aria-invalid:border-ink aria-invalid:shadow-[inset_0_0_0_1px_var(--color-ink)]",
);

type Described = {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  className?: string;
};

function FieldShell({
  id,
  label,
  hint,
  error,
  className,
  children,
}: Described & { children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

export function FieldError({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  return (
    <p id={id} className="flex items-center gap-1.5 text-xs font-bold">
      <AlertCircle
        className="size-3.5 shrink-0"
        strokeWidth={2.5}
        aria-hidden
      />
      {children}
    </p>
  );
}

/** aria wiring shared by every control. */
export function describe({ id, hint, error }: Described) {
  const ids = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean);
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": ids.join(" ") || undefined,
  } as const;
}

export function TextField({
  id,
  label,
  hint,
  error,
  className,
  ...input
}: Described & Omit<ComponentProps<"input">, "id">) {
  const field = { id, label, hint, error };
  return (
    <FieldShell {...field} className={className}>
      <input
        {...input}
        {...describe(field)}
        className={cn(controlClass, "h-10")}
      />
    </FieldShell>
  );
}

export function TextAreaField({
  id,
  label,
  hint,
  error,
  className,
  ...textarea
}: Described & Omit<ComponentProps<"textarea">, "id">) {
  const field = { id, label, hint, error };
  return (
    <FieldShell {...field} className={className}>
      <textarea
        {...textarea}
        {...describe(field)}
        className={cn(controlClass, "min-h-24 py-2 leading-relaxed")}
      />
    </FieldShell>
  );
}

export function SelectField({
  id,
  label,
  hint,
  error,
  className,
  children,
  ...select
}: Described & Omit<ComponentProps<"select">, "id">) {
  const field = { id, label, hint, error };
  return (
    <FieldShell {...field} className={className}>
      <select
        {...select}
        {...describe(field)}
        className={cn(controlClass, "h-10 pr-8")}
      >
        {children}
      </select>
    </FieldShell>
  );
}

/** A titled group of fields, with its heading beside the fields from `sm` up. */
export function FormSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-5 border-t pt-6 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-8"
    >
      <div className="flex flex-col gap-1">
        <h2 id={id} className="text-base font-bold">
          {title}
        </h2>
        {description && <p className="text-xs text-muted">{description}</p>}
      </div>
      <div className="grid min-w-0 content-start gap-5 sm:grid-cols-2">
        {children}
      </div>
    </section>
  );
}
