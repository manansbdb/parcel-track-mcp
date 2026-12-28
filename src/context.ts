import { loadConfig, type AppConfig } from "./config.js";
import { TrackingService } from "./services/trackingService.js";
import { WatchlistService } from "./services/watchlist.js";

export interface AppContext {
  config: AppConfig;
  watchlist: WatchlistService;
  tracking: TrackingService;
}

export function createAppContext(overrides: Partial<AppConfig> = {}): AppContext {
  const config = loadConfig(overrides);
  const watchlist = new WatchlistService(config.dataDir);
  const tracking = new TrackingService(config, watchlist);
  return { config, watchlist, tracking };
}
