import type { AppConfig } from "../config.js";
import type { ProviderTrackResult, TrackRequest, TrackingEvent, TrackingProvider } from "../types.js";
import { httpRequest } from "../utils/http.js";
import { resolveCarrier } from "../services/carrierDetector.js";
import { normalizeStatus } from "./statusMap.js";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function eventFromUnknown(value: unknown): TrackingEvent | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }
  const description =
    asString(record.description) ??
    asString(record.event) ??
    asString(record.status) ??
    asString(record.message) ??
    asString(record.z) ??
    "Tracking update";
  const timestamp =
    asString(record.timestamp) ??
    asString(record.time) ??
    asString(record.datetime) ??
    asString(record.date) ??
    asString(record.a) ??
    new Date().toISOString();
  const location =
    asString(record.location) ?? asString(record.place) ?? asString(record.c) ?? asString(record.city);
  const country = asString(record.country) ?? asString(record.country_iso3) ?? asString(record.d);
  const statusRaw = asString(record.status) ?? asString(record.stage) ?? description;
  return {
    timestamp,
    location,
    country,
    status: normalizeStatus(statusRaw),
    description,
  };
}

function resultFromParts(
  request: TrackRequest,
  provider: string,
  events: TrackingEvent[],
  statusRaw: string | null,
  eta: string | null,
): ProviderTrackResult {
  const resolved = resolveCarrier(request.trackingNumber, request.carrierCode);
  const last = events[events.length - 1];
  return {
    tracking_number: request.trackingNumber,
    carrier_code: resolved.code,
    carrier_name: resolved.name,
    status: last?.status ?? normalizeStatus(statusRaw),
    events,
    eta,
    official_url: resolved.official_url,
    provider,
    live: true,
    message: null,
  };
}

export class Track17Provider implements TrackingProvider {
  readonly id = "17track";
  readonly live = true;

  constructor(private readonly apiKey: string | null) {}

  isConfigured(): boolean {
    return this.apiKey !== null;
  }

  async track(request: TrackRequest): Promise<ProviderTrackResult> {
    if (!this.apiKey) {
      throw new Error("TRACK17_API_KEY is not configured");
    }
    const headers = { "17token": this.apiKey };
    await httpRequest("https://api.17track.net/track/v2.2/register", {
      method: "POST",
      headers,
      body: [{ number: request.trackingNumber }],
    });
    const payload = await httpRequest<unknown>("https://api.17track.net/track/v2.2/gettrackinfo", {
      method: "POST",
      headers,
      body: [{ number: request.trackingNumber }],
    });
    const root = asRecord(payload);
    const data = asRecord(root?.data);
    const accepted = asArray(data?.accepted);
    const first = asRecord(accepted[0]);
    const track = asRecord(first?.track);
    const providers = asArray(track?.z1).length > 0 ? asArray(track?.z1) : asArray(asRecord(track?.z0)?.events);
    const rawEvents = asArray(track?.z1).length > 0 ? asArray(track?.z1) : asArray(track?.z0);
    const events = (rawEvents.length > 0 ? rawEvents : providers)
      .map(eventFromUnknown)
      .filter((event): event is TrackingEvent => event !== null);
    return resultFromParts(request, this.id, events, asString(track?.e), asString(track?.eta));
  }
}

export class Ship24Provider implements TrackingProvider {
  readonly id = "ship24";
  readonly live = true;

  constructor(private readonly apiKey: string | null) {}

  isConfigured(): boolean {
    return this.apiKey !== null;
  }

  async track(request: TrackRequest): Promise<ProviderTrackResult> {
    if (!this.apiKey) {
      throw new Error("SHIP24_API_KEY is not configured");
    }
    const payload = await httpRequest<unknown>("https://api.ship24.com/public/v1/trackers/track", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}` },
      body: { trackingNumber: request.trackingNumber },
    });
    const root = asRecord(payload);
    const data = asRecord(root?.data);
    const trackings = asArray(data?.trackings);
    const first = asRecord(trackings[0]);
    const shipment = asRecord(first?.shipment);
    const events = asArray(first?.events)
      .map(eventFromUnknown)
      .filter((event): event is TrackingEvent => event !== null);
    return resultFromParts(
      request,
      this.id,
      events,
      asString(shipment?.statusCode) ?? asString(shipment?.statusMilestone),
      asString(shipment?.deliveryDate) ?? asString(asRecord(shipment?.estimatedDeliveryDate)?.to),
    );
  }
}

export class AfterShipProvider implements TrackingProvider {
  readonly id = "aftership";
  readonly live = true;

  constructor(private readonly apiKey: string | null) {}

  isConfigured(): boolean {
    return this.apiKey !== null;
  }

  async track(request: TrackRequest): Promise<ProviderTrackResult> {
    if (!this.apiKey) {
      throw new Error("AFTERSHIP_API_KEY is not configured");
    }
    const headers = { "as-api-key": this.apiKey };
    await httpRequest("https://api.aftership.com/tracking/2024-10/trackings", {
      method: "POST",
      headers,
      body: { tracking_number: request.trackingNumber },
    }).catch(() => undefined);

    const payload = await httpRequest<unknown>(
      `https://api.aftership.com/tracking/2024-10/trackings?tracking_numbers=${encodeURIComponent(request.trackingNumber)}`,
      { method: "GET", headers },
    );
    const root = asRecord(payload);
    const data = asRecord(root?.data);
    const trackings = asArray(data?.trackings);
    const first = asRecord(trackings[0]);
    const events = asArray(first?.checkpoints)
      .map(eventFromUnknown)
      .filter((event): event is TrackingEvent => event !== null);
    return resultFromParts(
      request,
      this.id,
      events,
      asString(first?.tag) ?? asString(first?.subtag_message),
      asString(first?.expected_delivery),
    );
  }
}

export class TrackingMoreProvider implements TrackingProvider {
  readonly id = "trackingmore";
  readonly live = true;

  constructor(private readonly apiKey: string | null) {}

  isConfigured(): boolean {
    return this.apiKey !== null;
  }

  async track(request: TrackRequest): Promise<ProviderTrackResult> {
    if (!this.apiKey) {
      throw new Error("TRACKINGMORE_API_KEY is not configured");
    }
    const headers = { "Tracking-Api-Key": this.apiKey };
    await httpRequest("https://api.trackingmore.com/v4/trackings/create", {
      method: "POST",
      headers,
      body: { tracking_number: request.trackingNumber },
    }).catch(() => undefined);

    const payload = await httpRequest<unknown>(
      `https://api.trackingmore.com/v4/trackings/get?tracking_numbers=${encodeURIComponent(request.trackingNumber)}`,
      { method: "GET", headers },
    );
    const root = asRecord(payload);
    const data = asArray(root?.data);
    const first = asRecord(data[0]);
    const origin = asRecord(first?.origin_info);
    const events = asArray(origin?.trackinfo)
      .map(eventFromUnknown)
      .filter((event): event is TrackingEvent => event !== null);
    return resultFromParts(
      request,
      this.id,
      events,
      asString(first?.delivery_status) ?? asString(first?.status),
      asString(first?.scheduled_delivery_date),
    );
  }
}

export function createAggregatorProviders(config: AppConfig): TrackingProvider[] {
  return [
    new Track17Provider(config.track17ApiKey),
    new Ship24Provider(config.ship24ApiKey),
    new AfterShipProvider(config.aftershipApiKey),
    new TrackingMoreProvider(config.trackingmoreApiKey),
  ];
}
