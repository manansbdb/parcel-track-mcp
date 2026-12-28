import { z } from "zod";
import { TRACKING_STATUSES } from "../types.js";

export const trackingStatusSchema = z.enum(TRACKING_STATUSES);

export const trackingEventSchema = z.object({
  timestamp: z.string().describe("ISO-8601 event timestamp"),
  location: z.string().nullable().describe("Event location, if known"),
  country: z.string().nullable().describe("ISO country code or country name"),
  status: trackingStatusSchema.describe("Normalized shipment status at this event"),
  description: z.string().describe("Human-readable event description"),
});

export const shipmentSchema = z.object({
  id: z.string().describe("Stable watchlist identifier"),
  tracking_number: z.string().describe("Normalized tracking number"),
  carrier_code: z.string().describe("Internal carrier code"),
  carrier_name: z.string().describe("Carrier display name"),
  label: z.string().nullable().describe("Optional user label"),
  merchant: z.string().nullable().describe("Merchant or store name"),
  order_id: z.string().nullable().describe("Merchant order identifier"),
  status: trackingStatusSchema.describe("Current normalized status"),
  events: z.array(trackingEventSchema).describe("Known tracking events"),
  eta: z.string().nullable().describe("Estimated delivery date if known"),
  official_url: z.string().describe("Official carrier tracking URL"),
  archived: z.boolean().describe("Whether the shipment is archived"),
  created_at: z.string().describe("Creation timestamp"),
  updated_at: z.string().describe("Last update timestamp"),
  last_checked_at: z.string().nullable().describe("Last live or local check timestamp"),
  notes: z.string().nullable().describe("Optional notes"),
  source: z.enum(["manual", "email", "demo", "webhook"]).describe("How the shipment entered the watchlist"),
});

export const paginationInput = {
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(20)
    .describe("Maximum number of items to return (1-100)"),
  offset: z.number().int().min(0).default(0).describe("Number of items to skip"),
};
