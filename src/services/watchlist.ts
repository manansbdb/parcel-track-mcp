import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { WATCHLIST_FILENAME } from "../constants.js";
import type { PaginatedResult, Shipment, TrackingEvent, TrackingStatus, WatchlistFile } from "../types.js";
import { TRACKING_STATUSES } from "../types.js";
import { normalizeTrackingNumber } from "../utils/checksums.js";
import { resolveCarrier } from "./carrierDetector.js";

export interface AddShipmentInput {
  tracking_number: string;
  carrier_code?: string;
  label?: string | null;
  merchant?: string | null;
  order_id?: string | null;
  notes?: string | null;
  status?: TrackingStatus;
  events?: TrackingEvent[];
  eta?: string | null;
  source?: Shipment["source"];
}

export interface ListShipmentsOptions {
  archived?: boolean;
  status?: TrackingStatus;
  carrier_code?: string;
  query?: string;
  limit: number;
  offset: number;
}

function nowIso(): string {
  return new Date().toISOString();
}

function shipmentId(trackingNumber: string, carrierCode: string): string {
  return `${carrierCode}:${normalizeTrackingNumber(trackingNumber)}`;
}

function eventFingerprint(event: TrackingEvent): string {
  return [event.timestamp, event.status, event.description, event.location ?? "", event.country ?? ""].join("|");
}

function emptyFile(): WatchlistFile {
  return { version: 1, shipments: [] };
}

export class WatchlistService {
  private readonly filePath: string;
  private cache: WatchlistFile;

  constructor(dataDir: string) {
    this.filePath = join(dataDir, WATCHLIST_FILENAME);
    mkdirSync(dataDir, { recursive: true });
    this.cache = this.readFromDisk();
  }

  get path(): string {
    return this.filePath;
  }

  private readFromDisk(): WatchlistFile {
    if (!existsSync(this.filePath)) {
      return emptyFile();
    }
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, "utf8")) as WatchlistFile;
      if (!Array.isArray(parsed.shipments)) {
        return emptyFile();
      }
      return { version: 1, shipments: parsed.shipments };
    } catch {
      return emptyFile();
    }
  }

  private persist(): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.${process.pid}.tmp`;
    writeFileSync(tmp, `${JSON.stringify(this.cache, null, 2)}\n`, "utf8");
    renameSync(tmp, this.filePath);
  }

  reload(): void {
    this.cache = this.readFromDisk();
  }

  all(): Shipment[] {
    return [...this.cache.shipments];
  }

  getById(id: string): Shipment | undefined {
    return this.cache.shipments.find((shipment) => shipment.id === id);
  }

  findByTracking(trackingNumber: string, carrierCode?: string): Shipment | undefined {
    const normalized = normalizeTrackingNumber(trackingNumber);
    return this.cache.shipments.find((shipment) => {
      if (shipment.tracking_number !== normalized) {
        return false;
      }
      return carrierCode ? shipment.carrier_code === carrierCode : true;
    });
  }

  addShipment(input: AddShipmentInput): Shipment {
    const trackingNumber = normalizeTrackingNumber(input.tracking_number);
    const resolved = resolveCarrier(trackingNumber, input.carrier_code);
    const existing = this.findByTracking(trackingNumber, resolved.code) ?? this.findByTracking(trackingNumber);
    const timestamp = nowIso();

    if (existing) {
      existing.label = input.label ?? existing.label;
      existing.merchant = input.merchant ?? existing.merchant;
      existing.order_id = input.order_id ?? existing.order_id;
      existing.notes = input.notes ?? existing.notes;
      existing.carrier_code = resolved.code === "unknown" ? existing.carrier_code : resolved.code;
      existing.carrier_name = resolved.code === "unknown" ? existing.carrier_name : resolved.name;
      existing.official_url = resolved.official_url;
      if (input.status && TRACKING_STATUSES.includes(input.status)) {
        existing.status = input.status;
      }
      if (input.events && input.events.length > 0) {
        existing.events = mergeEvents(existing.events, input.events);
      }
      if (input.eta !== undefined) {
        existing.eta = input.eta;
      }
      existing.archived = false;
      existing.updated_at = timestamp;
      this.persist();
      return existing;
    }

    const shipment: Shipment = {
      id: shipmentId(trackingNumber, resolved.code),
      tracking_number: trackingNumber,
      carrier_code: resolved.code,
      carrier_name: resolved.name,
      label: input.label ?? null,
      merchant: input.merchant ?? null,
      order_id: input.order_id ?? null,
      status: input.status ?? "pending",
      events: input.events ?? [],
      eta: input.eta ?? null,
      official_url: resolved.official_url,
      archived: false,
      created_at: timestamp,
      updated_at: timestamp,
      last_checked_at: null,
      notes: input.notes ?? null,
      source: input.source ?? "manual",
    };
    this.cache.shipments.push(shipment);
    this.persist();
    return shipment;
  }

  updateFromTrack(
    shipment: Shipment,
    update: {
      status: TrackingStatus;
      events: TrackingEvent[];
      eta: string | null;
      official_url: string;
      carrier_code?: string;
      carrier_name?: string;
    },
  ): Shipment {
    shipment.status = update.status;
    shipment.events = mergeEvents(shipment.events, update.events);
    shipment.eta = update.eta;
    shipment.official_url = update.official_url;
    if (update.carrier_code) {
      shipment.carrier_code = update.carrier_code;
    }
    if (update.carrier_name) {
      shipment.carrier_name = update.carrier_name;
    }
    shipment.last_checked_at = nowIso();
    shipment.updated_at = shipment.last_checked_at;
    this.persist();
    return shipment;
  }

  archive(idOrTracking: string): Shipment {
    const shipment =
      this.getById(idOrTracking) ?? this.findByTracking(idOrTracking);
    if (!shipment) {
      throw new Error(`Shipment not found: ${idOrTracking}`);
    }
    shipment.archived = true;
    shipment.updated_at = nowIso();
    this.persist();
    return shipment;
  }

  list(options: ListShipmentsOptions): PaginatedResult<Shipment> {
    const query = options.query?.trim().toLowerCase();
    const filtered = this.cache.shipments.filter((shipment) => {
      if (options.archived === undefined) {
        if (shipment.archived) {
          return false;
        }
      } else if (shipment.archived !== options.archived) {
        return false;
      }
      if (options.status && shipment.status !== options.status) {
        return false;
      }
      if (options.carrier_code && shipment.carrier_code !== options.carrier_code) {
        return false;
      }
      if (query) {
        const blob = [
          shipment.tracking_number,
          shipment.carrier_name,
          shipment.label ?? "",
          shipment.merchant ?? "",
          shipment.order_id ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!blob.includes(query)) {
          return false;
        }
      }
      return true;
    });

    const items = filtered.slice(options.offset, options.offset + options.limit);
    const nextOffset = options.offset + items.length;
    const hasMore = nextOffset < filtered.length;
    return {
      total: filtered.length,
      count: items.length,
      offset: options.offset,
      limit: options.limit,
      items,
      has_more: hasMore,
      next_offset: hasMore ? nextOffset : null,
    };
  }

  active(): Shipment[] {
    return this.cache.shipments.filter((shipment) => !shipment.archived);
  }
}

export function mergeEvents(existing: TrackingEvent[], incoming: TrackingEvent[]): TrackingEvent[] {
  const seen = new Set(existing.map(eventFingerprint));
  const merged = [...existing];
  for (const event of incoming) {
    const fingerprint = eventFingerprint(event);
    if (!seen.has(fingerprint)) {
      seen.add(fingerprint);
      merged.push(event);
    }
  }
  merged.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return merged;
}

export function diffEvents(previous: TrackingEvent[], next: TrackingEvent[]): TrackingEvent[] {
  const seen = new Set(previous.map(eventFingerprint));
  return next.filter((event) => !seen.has(eventFingerprint(event)));
}
