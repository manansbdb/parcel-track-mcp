import type { ProviderTrackResult, TrackRequest, TrackingProvider } from "../types.js";
import { resolveCarrier } from "../services/carrierDetector.js";
import type { WatchlistService } from "../services/watchlist.js";

export class LocalTrackingProvider implements TrackingProvider {
  readonly id = "local";
  readonly live = false;

  constructor(private readonly watchlist: WatchlistService) {}

  isConfigured(): boolean {
    return true;
  }

  async track(request: TrackRequest): Promise<ProviderTrackResult> {
    const resolved = resolveCarrier(request.trackingNumber, request.carrierCode);
    const stored = this.watchlist.findByTracking(request.trackingNumber, request.carrierCode);
    return {
      tracking_number: request.trackingNumber,
      carrier_code: stored?.carrier_code ?? resolved.code,
      carrier_name: stored?.carrier_name ?? resolved.name,
      status: stored?.status ?? "pending",
      events: stored?.events ?? [],
      eta: stored?.eta ?? null,
      official_url: stored?.official_url ?? resolved.official_url,
      provider: this.id,
      live: false,
      message:
        "No aggregator API key configured. Returning local watchlist state and the official carrier tracking URL. Set TRACK17_API_KEY, SHIP24_API_KEY, AFTERSHIP_API_KEY, or TRACKINGMORE_API_KEY for live events.",
    };
  }
}
