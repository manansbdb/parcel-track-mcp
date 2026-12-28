export const TRACKING_STATUSES = [
  "pending",
  "info_received",
  "in_transit",
  "customs",
  "out_for_delivery",
  "ready_for_pickup",
  "exception",
  "delivered",
  "expired",
] as const;

export type TrackingStatus = (typeof TRACKING_STATUSES)[number];

export type CarrierRegion = "europe" | "south_america" | "global";

export interface TrackingEvent {
  timestamp: string;
  location: string | null;
  country: string | null;
  status: TrackingStatus;
  description: string;
}

export interface Shipment {
  id: string;
  tracking_number: string;
  carrier_code: string;
  carrier_name: string;
  label: string | null;
  merchant: string | null;
  order_id: string | null;
  status: TrackingStatus;
  events: TrackingEvent[];
  eta: string | null;
  official_url: string;
  archived: boolean;
  created_at: string;
  updated_at: string;
  last_checked_at: string | null;
  notes: string | null;
  source: "manual" | "email" | "demo" | "webhook";
}

export interface CarrierDefinition {
  code: string;
  name: string;
  countries: string[];
  regions: CarrierRegion[];
  patterns: RegExp[];
  trackingUrlTemplate: string;
  senderDomains: string[];
  keywords: string[];
  urlHosts: string[];
  validate?: (trackingNumber: string) => boolean;
}

export interface CarrierMatch {
  carrier_code: string;
  carrier_name: string;
  confidence: number;
  reasons: string[];
  official_url: string;
  regions: CarrierRegion[];
  countries: string[];
}

export interface ExtractedTrackingNumber {
  tracking_number: string;
  carriers: CarrierMatch[];
  official_url: string | null;
  source: "pattern" | "url" | "labeled";
}

export interface EmailExtractionResult {
  language_hints: string[];
  tracking_numbers: ExtractedTrackingNumber[];
  merchants: string[];
  order_ids: string[];
  saved_shipments: Shipment[];
  warnings: string[];
}

export interface StatusChange {
  shipment_id: string;
  tracking_number: string;
  carrier_code: string;
  previous_status: TrackingStatus;
  current_status: TrackingStatus;
  new_events: TrackingEvent[];
  eta_changed: boolean;
  previous_eta: string | null;
  current_eta: string | null;
}

export interface PaginatedResult<T> {
  total: number;
  count: number;
  offset: number;
  limit: number;
  items: T[];
  has_more: boolean;
  next_offset: number | null;
}

export interface TrackRequest {
  trackingNumber: string;
  carrierCode?: string;
}

export interface ProviderTrackResult {
  tracking_number: string;
  carrier_code: string;
  carrier_name: string;
  status: TrackingStatus;
  events: TrackingEvent[];
  eta: string | null;
  official_url: string;
  provider: string;
  live: boolean;
  message: string | null;
}

export interface TrackingProvider {
  readonly id: string;
  readonly live: boolean;
  isConfigured(): boolean;
  track(request: TrackRequest): Promise<ProviderTrackResult>;
}

export interface WatchlistFile {
  version: 1;
  shipments: Shipment[];
}
