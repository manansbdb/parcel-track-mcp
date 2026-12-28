import { describe, expect, it } from "vitest";
import { TrackingService } from "../../src/services/trackingService.js";
import { WatchlistService, diffEvents } from "../../src/services/watchlist.js";
import { loadConfig } from "../../src/config.js";
import { tempDataDir } from "../helpers.js";

describe("watchlist persistence and change detection", () => {
  it("persists shipments across service instances", () => {
    const dir = tempDataDir();
    const first = new WatchlistService(dir);
    first.addShipment({
      tracking_number: "AA123456785BR",
      carrier_code: "correios_br",
      merchant: "Mercado Livre",
      label: "Phone case",
    });

    const second = new WatchlistService(dir);
    const stored = second.findByTracking("AA123456785BR");
    expect(stored?.merchant).toBe("Mercado Livre");
    expect(stored?.official_url).toContain("correios.com.br");
  });

  it("returns only new events and status transitions", async () => {
    const dir = tempDataDir();
    const config = loadConfig({
      demo: true,
      dataDir: dir,
      track17ApiKey: null,
      ship24ApiKey: null,
      aftershipApiKey: null,
      trackingmoreApiKey: null,
    });
    const watchlist = new WatchlistService(dir);
    const tracking = new TrackingService(config, watchlist);
    const before = watchlist.findByTracking("RA123456785IE");
    expect(before?.status).toBe("in_transit");

    const changes = await tracking.checkUpdates({ tracking_numbers: ["RA123456785IE"] });
    expect(changes).toHaveLength(1);
    expect(changes[0]?.previous_status).toBe("in_transit");
    expect(changes[0]?.current_status).toBe("out_for_delivery");
    expect(changes[0]?.new_events[0]?.description).toContain("Cork");

    const second = await tracking.checkUpdates({ tracking_numbers: ["RA123456785IE"] });
    expect(second).toHaveLength(0);
  });

  it("diffs events by fingerprint", () => {
    const previous = [
      {
        timestamp: "2026-12-20T08:10:00.000Z",
        location: "Dublin",
        country: "IE",
        status: "info_received" as const,
        description: "Accepted",
      },
    ];
    const next = [
      ...previous,
      {
        timestamp: "2026-12-21T08:10:00.000Z",
        location: "Cork",
        country: "IE",
        status: "in_transit" as const,
        description: "Arrived",
      },
    ];
    expect(diffEvents(previous, next)).toHaveLength(1);
  });
});
