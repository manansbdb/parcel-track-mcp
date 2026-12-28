import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { AppContext } from "../context.js";
import { serializeCarrier } from "../data/carriers.js";
import { paginationInput, shipmentSchema, trackingEventSchema, trackingStatusSchema } from "../schemas/common.js";
import { detectCarriers, carriersByRegion } from "../services/carrierDetector.js";
import { extractFromEmail } from "../services/emailExtractor.js";
import { TRACKING_STATUSES } from "../types.js";
import { safeErrorMessage, toolError, toolSuccess } from "../utils/response.js";

const carrierMatchSchema = z.object({
  carrier_code: z.string().describe("Internal carrier code"),
  carrier_name: z.string().describe("Carrier display name"),
  confidence: z.number().describe("Confidence score from 0 to 0.99"),
  reasons: z.array(z.string()).describe("Why this carrier matched"),
  official_url: z.string().describe("Official tracking URL"),
  regions: z.array(z.enum(["europe", "south_america", "global"])).describe("Carrier regions"),
  countries: z.array(z.string()).describe("Country or market tags"),
});

export function registerTools(server: McpServer, ctx: AppContext): void {
  server.registerTool(
    "parcel_extract_from_email",
    {
      title: "Extract tracking from email",
      description:
        "Extract tracking numbers, carriers, merchant, order IDs, and official tracking URLs from raw email content in English, Portuguese, or Spanish. Optionally saves finds to the local watchlist.\n\nUse when: an AI is reading a shipping, dispatch, or order email and needs tracking codes immediately.\nDo NOT use when: you already have a clean tracking number (use parcel_detect_carrier or parcel_track).",
      inputSchema: {
        subject: z.string().max(500).describe("Email subject line"),
        from: z.string().max(320).describe("Email From header or sender address"),
        body: z.string().min(1).max(100_000).describe("Email body as plain text or HTML"),
        auto_save: z
          .boolean()
          .default(false)
          .describe("If true, save extracted shipments into the local watchlist"),
      },
      outputSchema: {
        language_hints: z.array(z.string()).describe("Detected language hints"),
        tracking_numbers: z
          .array(
            z.object({
              tracking_number: z.string(),
              carriers: z.array(carrierMatchSchema),
              official_url: z.string().nullable(),
              source: z.enum(["pattern", "url", "labeled"]),
            }),
          )
          .describe("Extracted tracking numbers"),
        merchants: z.array(z.string()).describe("Detected merchants"),
        order_ids: z.array(z.string()).describe("Detected order IDs"),
        saved_shipments: z.array(shipmentSchema).describe("Watchlist rows saved when auto_save is true"),
        warnings: z.array(z.string()).describe("Low-confidence candidates that were ignored"),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async ({ subject, from, body, auto_save }) => {
      try {
        const result = extractFromEmail({ subject, from, body, auto_save }, ctx.watchlist);
        return toolSuccess({ ...result });
      } catch (error) {
        return toolError(safeErrorMessage(error), "Check that subject, from, and body are strings.");
      }
    },
  );

  server.registerTool(
    "parcel_detect_carrier",
    {
      title: "Detect carrier from tracking number",
      description:
        "Detect likely carriers for a tracking number using format patterns, checksums, sender hints, and optional email text.\n\nUse when: you have a tracking number and need the carrier plus official URL.\nDo NOT use when: you need live checkpoint history (use parcel_track).",
      inputSchema: {
        tracking_number: z.string().min(6).max(40).describe("Tracking number to classify"),
        sender: z.string().max(320).optional().describe("Optional email sender or domain"),
        text: z.string().max(20_000).optional().describe("Optional surrounding email or page text"),
        url: z.string().max(2_000).optional().describe("Optional tracking URL found in the message"),
      },
      outputSchema: {
        tracking_number: z.string().describe("Normalized tracking number"),
        matches: z.array(carrierMatchSchema).describe("Ranked carrier matches"),
        best_match: carrierMatchSchema.nullable().describe("Highest-confidence carrier, if any"),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ tracking_number, sender, text, url }) => {
      try {
        const matches = detectCarriers({ tracking_number, sender, text, url });
        return toolSuccess({
          tracking_number: tracking_number.replace(/[\s-]/g, "").toUpperCase(),
          matches,
          best_match: matches[0] ?? null,
        });
      } catch (error) {
        return toolError(safeErrorMessage(error), "Provide a tracking number with at least 6 characters.");
      }
    },
  );

  server.registerTool(
    "parcel_track",
    {
      title: "Track a parcel",
      description:
        "Track a parcel using demo data, a configured aggregator API, or the local watchlist fallback. Persists the latest known state.\n\nUse when: you need the current status, events, ETA, and official URL for a tracking number.\nDo NOT use when: you only want to parse an email (use parcel_extract_from_email).",
      inputSchema: {
        tracking_number: z.string().min(6).max(40).describe("Tracking number to look up"),
        carrier_code: z.string().min(2).max(40).optional().describe("Optional carrier code from parcel_list_carriers"),
      },
      outputSchema: {
        tracking_number: z.string(),
        carrier_code: z.string(),
        carrier_name: z.string(),
        status: trackingStatusSchema,
        events: z.array(trackingEventSchema),
        eta: z.string().nullable(),
        official_url: z.string(),
        provider: z.string(),
        live: z.boolean(),
        message: z.string().nullable(),
        shipment: shipmentSchema,
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ tracking_number, carrier_code }) => {
      try {
        const { result, shipment } = await ctx.tracking.trackAndPersist(tracking_number, carrier_code);
        return toolSuccess({ ...result, shipment });
      } catch (error) {
        return toolError(
          safeErrorMessage(error),
          "Verify the tracking number, or retry later if a live provider is rate-limited.",
        );
      }
    },
  );

  server.registerTool(
    "parcel_add_shipment",
    {
      title: "Add shipment to watchlist",
      description:
        "Add or update a shipment on the local watchlist. Supports manual or webhook status updates when live APIs are unavailable.\n\nUse when: the user wants to watch a parcel, or an email/webhook provided a new status.\nDo NOT use when: you only need a one-off lookup without saving (use parcel_track).",
      inputSchema: {
        tracking_number: z.string().min(6).max(40).describe("Tracking number to watch"),
        carrier_code: z.string().min(2).max(40).optional().describe("Optional carrier code"),
        label: z.string().max(120).optional().describe("Friendly label"),
        merchant: z.string().max(80).optional().describe("Merchant or store name"),
        order_id: z.string().max(64).optional().describe("Merchant order ID"),
        notes: z.string().max(500).optional().describe("Free-form notes"),
        status: trackingStatusSchema.optional().describe("Optional manual status update"),
        event_description: z.string().max(300).optional().describe("Optional manual event description"),
        event_location: z.string().max(120).optional().describe("Optional manual event location"),
        event_country: z.string().max(8).optional().describe("Optional ISO country code"),
        eta: z.string().max(40).optional().describe("Optional ETA"),
        source: z.enum(["manual", "email", "webhook"]).default("manual").describe("How this update was obtained"),
      },
      outputSchema: {
        shipment: shipmentSchema.describe("Saved watchlist shipment"),
        created: z.boolean().describe("True when a new watchlist row was created"),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (input) => {
      try {
        const existing = ctx.watchlist.findByTracking(input.tracking_number, input.carrier_code);
        const events =
          input.event_description !== undefined
            ? [
                {
                  timestamp: new Date().toISOString(),
                  location: input.event_location ?? null,
                  country: input.event_country ?? null,
                  status: input.status ?? existing?.status ?? "info_received",
                  description: input.event_description,
                },
              ]
            : undefined;
        const shipment = ctx.watchlist.addShipment({
          tracking_number: input.tracking_number,
          carrier_code: input.carrier_code,
          label: input.label,
          merchant: input.merchant,
          order_id: input.order_id,
          notes: input.notes,
          status: input.status,
          events,
          eta: input.eta,
          source: input.source,
        });
        return toolSuccess({ shipment, created: existing === undefined });
      } catch (error) {
        return toolError(safeErrorMessage(error), "Provide a valid tracking number.");
      }
    },
  );

  server.registerTool(
    "parcel_list_shipments",
    {
      title: "List watched shipments",
      description:
        "List shipments stored in the local watchlist with pagination and optional filters.\n\nUse when: you need the current watchlist, including archived rows.\nDo NOT use when: you need only newly detected movements (use parcel_check_updates).",
      inputSchema: {
        ...paginationInput,
        archived: z.boolean().optional().describe("Filter by archived flag. Defaults to active shipments only."),
        status: trackingStatusSchema.optional().describe("Filter by normalized status"),
        carrier_code: z.string().max(40).optional().describe("Filter by carrier code"),
        query: z.string().max(80).optional().describe("Search label, merchant, order ID, or tracking number"),
      },
      outputSchema: {
        total: z.number(),
        count: z.number(),
        offset: z.number(),
        limit: z.number(),
        items: z.array(shipmentSchema),
        has_more: z.boolean(),
        next_offset: z.number().nullable(),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ limit, offset, archived, status, carrier_code, query }) => {
      try {
        const page = ctx.watchlist.list({ limit, offset, archived, status, carrier_code, query });
        return toolSuccess({ ...page });
      } catch (error) {
        return toolError(safeErrorMessage(error), "Use limit between 1 and 100.");
      }
    },
  );

  server.registerTool(
    "parcel_check_updates",
    {
      title: "Check shipment updates",
      description:
        "Refresh watched shipments and return ONLY new movements, status transitions, and ETA changes. Ideal for AI notification routines.\n\nUse when: checking what changed since the last poll.\nDo NOT use when: you need the full event history (use parcel_track or parcel_list_shipments).",
      inputSchema: {
        shipment_ids: z.array(z.string().min(3).max(80)).max(50).optional().describe("Optional watchlist IDs to refresh"),
        tracking_numbers: z
          .array(z.string().min(6).max(40))
          .max(50)
          .optional()
          .describe("Optional tracking numbers to refresh"),
        advance_demo: z
          .boolean()
          .default(true)
          .describe("In demo mode, reveal the next sample movement when checking updates"),
      },
      outputSchema: {
        checked: z.number().describe("Number of shipments refreshed"),
        changes: z.array(
          z.object({
            shipment_id: z.string(),
            tracking_number: z.string(),
            carrier_code: z.string(),
            previous_status: trackingStatusSchema,
            current_status: trackingStatusSchema,
            new_events: z.array(trackingEventSchema),
            eta_changed: z.boolean(),
            previous_eta: z.string().nullable(),
            current_eta: z.string().nullable(),
          }),
        ),
        has_changes: z.boolean(),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async ({ shipment_ids, tracking_numbers, advance_demo }) => {
      try {
        const before = ctx.watchlist.active().length;
        const changes = await ctx.tracking.checkUpdates({ shipment_ids, tracking_numbers, advance_demo });
        return toolSuccess({
          checked: before,
          changes,
          has_changes: changes.length > 0,
        });
      } catch (error) {
        return toolError(safeErrorMessage(error), "Retry later if a live tracking provider failed.");
      }
    },
  );

  server.registerTool(
    "parcel_archive_shipment",
    {
      title: "Archive a watched shipment",
      description:
        "Archive a shipment so it no longer appears in the active watchlist or default update checks.\n\nUse when: a parcel is delivered or the user no longer wants alerts.\nDo NOT use when: you only want to hide it temporarily from a filtered list (use parcel_list_shipments filters).",
      inputSchema: {
        shipment_id: z.string().min(3).max(80).optional().describe("Watchlist shipment ID"),
        tracking_number: z.string().min(6).max(40).optional().describe("Tracking number if ID is unknown"),
      },
      outputSchema: {
        shipment: shipmentSchema.describe("Archived shipment"),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ shipment_id, tracking_number }) => {
      try {
        const key = shipment_id ?? tracking_number;
        if (!key) {
          return toolError("shipment_id or tracking_number is required", "Pass one identifier.");
        }
        const shipment = ctx.watchlist.archive(key);
        return toolSuccess({ shipment });
      } catch (error) {
        return toolError(safeErrorMessage(error), "List shipments first to confirm the ID or tracking number.");
      }
    },
  );

  server.registerTool(
    "parcel_list_carriers",
    {
      title: "List supported carriers",
      description:
        "List supported Europe, South America, and global carriers with codes, countries, and official tracking URL templates.\n\nUse when: choosing a carrier_code or showing coverage.\nDo NOT use when: classifying a specific tracking number (use parcel_detect_carrier).",
      inputSchema: {
        ...paginationInput,
        region: z.enum(["europe", "south_america", "global"]).optional().describe("Optional region filter"),
        query: z.string().max(80).optional().describe("Search carrier name, code, or country"),
      },
      outputSchema: {
        total: z.number(),
        count: z.number(),
        offset: z.number(),
        limit: z.number(),
        items: z.array(
          z.object({
            code: z.string(),
            name: z.string(),
            countries: z.array(z.string()),
            regions: z.array(z.enum(["europe", "south_america", "global"])),
            tracking_url_template: z.string(),
            sender_domains: z.array(z.string()),
          }),
        ),
        has_more: z.boolean(),
        next_offset: z.number().nullable(),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ limit, offset, region, query }) => {
      try {
        const needle = query?.trim().toLowerCase();
        const filtered = carriersByRegion(region).filter((carrier) => {
          if (!needle) {
            return true;
          }
          const blob = `${carrier.code} ${carrier.name} ${carrier.countries.join(" ")}`.toLowerCase();
          return blob.includes(needle);
        });
        const items = filtered.slice(offset, offset + limit).map(serializeCarrier);
        const next = offset + items.length;
        const hasMore = next < filtered.length;
        return toolSuccess({
          total: filtered.length,
          count: items.length,
          offset,
          limit,
          items,
          has_more: hasMore,
          next_offset: hasMore ? next : null,
        });
      } catch (error) {
        return toolError(safeErrorMessage(error), "Use a valid region filter if provided.");
      }
    },
  );

  server.registerTool(
    "parcel_get_status",
    {
      title: "Get server and watchlist status",
      description:
        "Return server mode, configured providers, watchlist counts, and status histogram. Does not call live carrier APIs.\n\nUse when: checking whether demo mode or aggregator keys are active.\nDo NOT use when: you need checkpoint details for one parcel (use parcel_track).",
      inputSchema: {},
      outputSchema: {
        server: z.string(),
        demo: z.boolean(),
        data_dir: z.string(),
        providers: z.array(z.string()),
        watchlist: z.object({
          total: z.number(),
          active: z.number(),
          archived: z.number(),
          by_status: z.record(z.string(), z.number()),
        }),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async () => {
      try {
        const all = ctx.watchlist.all();
        const byStatus: Record<string, number> = {};
        for (const status of TRACKING_STATUSES) {
          byStatus[status] = 0;
        }
        for (const shipment of all) {
          byStatus[shipment.status] = (byStatus[shipment.status] ?? 0) + 1;
        }
        return toolSuccess({
          server: "parcel-track-mcp-server",
          demo: ctx.config.demo,
          data_dir: ctx.config.dataDir,
          providers: ctx.tracking.configuredProviders(),
          watchlist: {
            total: all.length,
            active: all.filter((item) => !item.archived).length,
            archived: all.filter((item) => item.archived).length,
            by_status: byStatus,
          },
        });
      } catch (error) {
        return toolError(safeErrorMessage(error));
      }
    },
  );
}
