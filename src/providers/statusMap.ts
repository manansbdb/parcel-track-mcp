import type { TrackingStatus } from "../types.js";

const STATUS_ALIASES: Array<{ status: TrackingStatus; needles: string[] }> = [
  { status: "delivered", needles: ["delivered", "entregue", "entregado", "signed"] },
  { status: "out_for_delivery", needles: ["out for delivery", "saiu para entrega", "en reparto", "with courier"] },
  { status: "ready_for_pickup", needles: ["ready for pickup", "available for pickup", "aguardando retirada", "listo para recoger"] },
  { status: "customs", needles: ["customs", "aduana", "alfândega", "alfandega", "fiscaliza"] },
  { status: "exception", needles: ["exception", "failed", "returned", "undeliverable", "exceção", "excepcion"] },
  { status: "expired", needles: ["expired", "expirado"] },
  { status: "in_transit", needles: ["in transit", "transit", "em trânsito", "em transito", "en tránsito", "en transito", "processed"] },
  { status: "info_received", needles: ["info received", "information received", "label created", "posted", "postado"] },
  { status: "pending", needles: ["pending", "not found", "unknown"] },
];

export function normalizeStatus(raw: string | null | undefined): TrackingStatus {
  if (!raw) {
    return "pending";
  }
  const value = raw.toLowerCase();
  for (const entry of STATUS_ALIASES) {
    if (entry.needles.some((needle) => value.includes(needle))) {
      return entry.status;
    }
  }
  return "in_transit";
}
