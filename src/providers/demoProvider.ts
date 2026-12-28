import { DEMO_PROGRESS_EVENTS, DEMO_SHIPMENT_SEEDS } from "../data/demoShipments.js";
import type { ProviderTrackResult, TrackRequest, TrackingProvider } from "../types.js";
import { resolveCarrier } from "../services/carrierDetector.js";
import type { WatchlistService } from "../services/watchlist.js";
import { mergeEvents } from "../services/watchlist.js";

export class DemoTrackingProvider implements TrackingProvider {
  readonly id = "demo";
  readonly live = true;

  constructor(private readonly watchlist: WatchlistService) {}

  isConfigured(): boolean {
    return true;
  }

  seedIfEmpty(): void {
    if (this.watchlist.all().length > 0) {
      return;
    }
    const timestamp = new Date().toISOString();
    for (const seed of DEMO_SHIPMENT_SEEDS) {
      this.watchlist.addShipment({
        tracking_number: seed.tracking_number,
        carrier_code: seed.carrier_code,
        label: seed.label,
        merchant: seed.merchant,
        order_id: seed.order_id,
        notes: seed.notes,
        status: seed.status,
        events: seed.events,
        eta: seed.eta,
        source: "demo",
      });
      const stored = this.watchlist.findByTracking(seed.tracking_number, seed.carrier_code);
      if (stored) {
        stored.created_at = timestamp;
      }
    }
  }

  async track(request: TrackRequest): Promise<ProviderTrackResult> {
    const resolved = resolveCarrier(request.trackingNumber, request.carrierCode);
    const stored =
      this.watchlist.findByTracking(request.trackingNumber, request.carrierCode) ??
      this.watchlist.findByTracking(request.trackingNumber);
    const seed = DEMO_SHIPMENT_SEEDS.find(
      (item) => item.tracking_number === request.trackingNumber.replace(/[\s-]/g, "").toUpperCase(),
    );

    const baseEvents = stored?.events ?? seed?.events ?? [];
    return {
      tracking_number: request.trackingNumber,
      carrier_code: stored?.carrier_code ?? seed?.carrier_code ?? resolved.code,
      carrier_name: stored?.carrier_name ?? seed?.carrier_name ?? resolved.name,
      status: stored?.status ?? seed?.status ?? "pending",
      events: baseEvents,
      eta: stored?.eta ?? seed?.eta ?? null,
      official_url: stored?.official_url ?? seed?.official_url ?? resolved.official_url,
      provider: this.id,
      live: true,
      message: "Demo mode: returning realistic sample tracking events.",
    };
  }

  nextDemoEvent(shipmentId: string) {
    return DEMO_PROGRESS_EVENTS[shipmentId] ?? null;
  }

  applyProgress(shipmentId: string): void {
    const shipment = this.watchlist.getById(shipmentId);
    const next = DEMO_PROGRESS_EVENTS[shipmentId];
    if (!shipment || !next) {
      return;
    }
    const already = shipment.events.some(
      (event) => event.timestamp === next.timestamp && event.description === next.description,
    );
    if (already) {
      return;
    }
    this.watchlist.updateFromTrack(shipment, {
      status: next.status,
      events: mergeEvents(shipment.events, [next]),
      eta: shipment.eta,
      official_url: shipment.official_url,
    });
  }
}
