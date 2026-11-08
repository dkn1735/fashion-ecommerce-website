"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import {
  expectedField,
  MAX_STOCK_QUANTITY,
  quantityField,
  SIZES_FIELD,
  stockToFormValues,
  type StockFormValues,
} from "@/lib/admin/stock-input";
import { getStockState } from "@/lib/types";

import type { StockFormState } from "../actions";
import { TextField } from "../../_components/form-field";

type Row = { size: string; quantity: number; held: number };

type Props = {
  productId: number;
  productName: string;
  rows: Row[];
  action: (
    state: StockFormState,
    formData: FormData,
  ) => Promise<StockFormState>;
};

const STATE_LABEL = {
  "sold-out": "Sold out",
  "low-stock": "Low",
  "in-stock": "",
} as const;

/**
 * Units available per size for one product. Validation happens on the server
 * (`noValidate`), with the rules in `stock-input.ts`.
 */
export function StockForm({ productId, productName, rows, action }: Props) {
  const [state, formAction, pending] = useActionState(action, {
    status: "idle",
  });
  const submission = state.status === "idle" ? 0 : state.submission;

  return (
    <StockFields
      // Remount after each answer so the fields take the new values.
      key={submission}
      productId={productId}
      productName={productName}
      rows={rows}
      state={state}
      formAction={formAction}
      pending={pending}
    />
  );
}

function StockFields({
  productId,
  productName,
  rows,
  state,
  formAction,
  pending,
}: Omit<Props, "action"> & {
  state: StockFormState;
  formAction: (formData: FormData) => void;
  pending: boolean;
}) {
  // What the form shows is fixed when it mounts. The page re-renders when
  // any product is saved, and a form that silently picked up newer numbers
  // would send them as what the admin saw, defeating the conflict check.
  const [stored] = useState<StockFormValues>(() => stockToFormValues(rows));
  const values = state.status === "error" ? state.values : stored;
  const errors = state.status === "error" ? state.errors : {};

  const formRef = useRef<HTMLFormElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const submission = state.status === "idle" ? 0 : state.submission;
  useEffect(() => {
    if (!submission) return;
    const firstInvalid = formRef.current?.querySelector<HTMLElement>(
      "[aria-invalid=true]",
    );
    (firstInvalid ?? noticeRef.current)?.focus();
  }, [submission]);

  const legendId = `stock-${productId}-legend`;

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="flex flex-col gap-4"
    >
      {state.status !== "idle" && (
        <div ref={noticeRef} tabIndex={-1} className="outline-none">
          <Notice
            role={state.status === "error" ? "alert" : "status"}
            tone={
              state.status === "error"
                ? "problem"
                : state.status === "saved"
                  ? "success"
                  : "info"
            }
          >
            {state.message}
          </Notice>
        </div>
      )}

      <input type="hidden" name={SIZES_FIELD} value={values[SIZES_FIELD]} />

      <fieldset aria-labelledby={legendId}>
        <legend id={legendId} className="sr-only">
          Units available per size, {productName}
        </legend>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-4">
          {rows.map((row, i) => {
            const shown = Number(values[expectedField(i)]);
            const label = Number.isFinite(shown)
              ? STATE_LABEL[getStockState({ stock: shown })]
              : "";
            const hint = [label, row.held > 0 && `${row.held} in checkout`]
              .filter(Boolean)
              .join(" · ");
            return (
              <div key={row.size}>
                <input
                  type="hidden"
                  name={expectedField(i)}
                  value={values[expectedField(i)]}
                />
                <TextField
                  id={`stock-${productId}-${i}`}
                  name={quantityField(i)}
                  label={row.size}
                  defaultValue={values[quantityField(i)]}
                  error={errors[quantityField(i)]}
                  hint={hint || undefined}
                  inputMode="numeric"
                  maxLength={String(MAX_STOCK_QUANTITY).length}
                  autoComplete="off"
                />
              </div>
            );
          })}
        </div>
      </fieldset>

      <div>
        <Button
          type="submit"
          variant="outline"
          size="sm"
          disabled={pending}
          aria-busy={pending}
        >
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          Save stock
          <span className="sr-only"> for {productName}</span>
        </Button>
      </div>
    </form>
  );
}
