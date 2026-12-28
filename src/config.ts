import { homedir } from "node:os";
import { join } from "node:path";
import { DEFAULT_DATA_DIR_NAME } from "./constants.js";

export interface AppConfig {
  demo: boolean;
  dataDir: string;
  host: string;
  port: number;
  track17ApiKey: string | null;
  ship24ApiKey: string | null;
  aftershipApiKey: string | null;
  trackingmoreApiKey: string | null;
}

function readEnv(name: string): string | null {
  const value = process.env[name];
  if (value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseBoolean(value: string | null): boolean {
  if (value === null) {
    return false;
  }
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

export function loadConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  const demoFromArgv = process.argv.includes("--demo");
  const portFromEnv = Number.parseInt(process.env.PORT ?? "3000", 10);

  return {
    demo: overrides.demo ?? (demoFromArgv || parseBoolean(readEnv("PARCEL_TRACK_DEMO"))),
    dataDir:
      overrides.dataDir ??
      readEnv("PARCEL_TRACK_DATA_DIR") ??
      join(homedir(), DEFAULT_DATA_DIR_NAME),
    host: overrides.host ?? readEnv("HOST") ?? "127.0.0.1",
    port: overrides.port ?? (Number.isFinite(portFromEnv) ? portFromEnv : 3000),
    track17ApiKey: overrides.track17ApiKey ?? readEnv("TRACK17_API_KEY"),
    ship24ApiKey: overrides.ship24ApiKey ?? readEnv("SHIP24_API_KEY"),
    aftershipApiKey: overrides.aftershipApiKey ?? readEnv("AFTERSHIP_API_KEY"),
    trackingmoreApiKey: overrides.trackingmoreApiKey ?? readEnv("TRACKINGMORE_API_KEY"),
  };
}
