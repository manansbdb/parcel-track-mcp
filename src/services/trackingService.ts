import type { AppConfig } from "../config.js";
import { DemoTrackingProvider } from "../providers/demoProvider.js";
import { LocalTrackingProvider } from "../providers/localProvider.js";
import { createAggregatorProviders } from "../providers/aggregators.js";
import type { ProviderTrackResult, Shipment, StatusChange, TrackingProvider } from "../types.js";
import { normalizeTrackingNumber } from "../utils/checksums.js";
import { logWarn } from "../utils/logger.js";
import { diffEvents, type WatchlistService } from "./watchlist.js";

export class TrackingService {
  private readonly local: LocalTrackingProvider;
  private readonly demo: DemoTrackingProvider;
  private readonly aggregators: TrackingProvider[];

  constructor(
    private readonly config: AppConfig,
    private readonly watchlist: WatchlistService,
  ) {
    this.local = new LocalTrackingProvider(watchlist);
    this.demo = new DemoTrackingProvider(watchlist);
    this.aggregators = createAggregatorProviders(config);
    if (config.demo) {
      this.demo.seedIfEmpty();
    }
  }

  configuredProviders(): string[] {
    if (this.config.demo) {
      return ["demo", "local"];
    }
    const live = this.aggregators.filter((provider) => provider.isConfigured()).map((provider) => provider.id);
    return [...live, "local"];
  }

  async track(trackingNumber: string, carrierCode?: string): Promise<ProviderTrackResult> {
    const normalized = normalizeTrackingNumber(trackingNumber);
    const request = { trackingNumber: normalized, carrierCode };

    if (this.config.demo) {
      return this.demo.track(request);
    }

    for (const provider of this.aggregators) {
      if (!provider.isConfigured()) {
        continue;
      }
      try {
        return await provider.track(request);
      } catch (error) {
        const message = error instanceof Error ? error.message : "provider error";
        logWarn(`Provider ${provider.id} failed: ${message}`);
      }
    }

    return this.local.track(request);
  }

  async trackAndPersist(trackingNumber: string, carrierCode?: string): Promise<{
    result: ProviderTrackResult;
    shipment: Shipment;
  }> {
    const result = await this.track(trackingNumber, carrierCode);
    let shipment =
      this.watchlist.findByTracking(result.tracking_number, result.carrier_code) ??
      this.watchlist.findByTracking(result.tracking_number);
    if (!shipment) {
      shipment = this.watchlist.addShipment({
        tracking_number: result.tracking_number,
        carrier_code: result.carrier_code === "unknown" ? carrierCode : result.carrier_code,
        status: result.status,
        events: result.events,
        eta: result.eta,
        source: this.config.demo ? "demo" : "manual",
      });
    }
    shipment = this.watchlist.updateFromTrack(shipment, {
      status: result.status,
      events: result.events,
      eta: result.eta,
      official_url: result.official_url,
      carrier_code: result.carrier_code,
      carrier_name: result.carrier_name,
    });
    return { result, shipment };
  }

  async checkUpdates(options: {
    shipment_ids?: string[];
    tracking_numbers?: string[];
    advance_demo?: boolean;
  }): Promise<StatusChange[]> {
    const targets = this.watchlist.active().filter((shipment) => {
      if (options.shipment_ids && options.shipment_ids.length > 0) {
        return options.shipment_ids.includes(shipment.id);
      }
      if (options.tracking_numbers && options.tracking_numbers.length > 0) {
        const wanted = options.tracking_numbers.map(normalizeTrackingNumber);
        return wanted.includes(shipment.tracking_number);
      }
      return true;
    });

    const changes: StatusChange[] = [];
    for (const shipment of targets) {
      const previousStatus = shipment.status;
      const previousEta = shipment.eta;
      const previousEvents = [...shipment.events];

      if (this.config.demo && options.advance_demo !== false) {
        this.demo.applyProgress(shipment.id);
      }

      const latest = this.watchlist.getById(shipment.id) ?? shipment;
      const result = await this.track(latest.tracking_number, latest.carrier_code);
      const mergedEvents = [...previousEvents];
      for (const event of result.events) {
        mergedEvents.push(event);
      }
      const newEvents = diffEvents(previousEvents, result.events.length > 0 ? result.events : latest.events);
      const currentStatus = result.events.length > 0 ? result.status : latest.status;
      const currentEta = result.eta ?? latest.eta;

      this.watchlist.updateFromTrack(latest, {
        status: currentStatus,
        events: result.events.length > 0 ? result.events : latest.events,
        eta: currentEta,
        official_url: result.official_url,
        carrier_code: result.carrier_code,
        carrier_name: result.carrier_name,
      });

      const statusChanged = previousStatus !== currentStatus;
      const etaChanged = previousEta !== currentEta;
      if (newEvents.length > 0 || statusChanged || etaChanged) {
        changes.push({
          shipment_id: latest.id,
          tracking_number: latest.tracking_number,
          carrier_code: latest.carrier_code,
          previous_status: previousStatus,
          current_status: currentStatus,
          new_events: newEvents,
          eta_changed: etaChanged,
          previous_eta: previousEta,
          current_eta: currentEta,
        });
      }
    }
    return changes;
  }
}
