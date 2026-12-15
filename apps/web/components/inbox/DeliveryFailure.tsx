import type { JSX } from "react";
import { deliveryErrorHint, formatDeliveryError, shortDeliveryError, type DeliveryError } from "@/lib/delivery-error";

/** Red "!" for a failed outbound message; the tooltip and accessible name carry Meta's reason. */
export function FailedTick({ deliveryError }: { deliveryError?: DeliveryError | null }): JSX.Element {
  const reason = formatDeliveryError(deliveryError);
  return (
    <span role="img" className="text-red-400 text-[10px] ml-1" title={reason || "Not delivered"} aria-label={reason ? `Not delivered: ${reason}` : "Not delivered"}>
      <span aria-hidden="true">!</span>
      {!reason && <span className="sr-only" data-testid="failed-tick-text">Not delivered</span>}
    </span>
  );
}

/** Visible, text-based reason under a failed outbound bubble. Nothing when Meta gave no reason. */
export function NotDeliveredNote({ status, deliveryError }: { status?: string | null; deliveryError?: DeliveryError | null }): JSX.Element | null {
  if (status !== "failed") return null;
  const short = shortDeliveryError(deliveryError);
  if (!short) return null;
  const hint = deliveryErrorHint(deliveryError);
  return (
    <div className="mt-1 text-right">
      <p data-testid="not-delivered" className="text-[11px] text-red-600" title={formatDeliveryError(deliveryError)}>
        Not delivered: {short}
      </p>
      {hint && (
        <p data-testid="delivery-hint" className="text-[10px] text-gray-600 mt-0.5 leading-snug">
          {hint.detail}
        </p>
      )}
    </div>
  );
}
