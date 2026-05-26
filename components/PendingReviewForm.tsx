"use client";

import { ReactNode } from "react";
import { useFormState } from "react-dom";
import { reviewPendingItemFormAction, FormActionState } from "@/lib/actions";

const initialState: FormActionState = {
  ok: true
};

export function PendingReviewForm({
  children,
  itemId
}: {
  children: ReactNode;
  itemId: string;
}) {
  const [state, formAction] = useFormState(reviewPendingItemFormAction, initialState);
  const errorMessage = state?.ok === false ? state.message : null;

  return (
    <form
      key={itemId}
      action={formAction}
      className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
    >
      {errorMessage ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {errorMessage}
        </div>
      ) : null}
      {children}
    </form>
  );
}
