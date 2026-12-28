import type { Shipment, TrackingEvent } from "../types.js";
import { buildOfficialUrl } from "./carriers.js";

function event(
  timestamp: string,
  location: string | null,
  country: string | null,
  status: TrackingEvent["status"],
  description: string,
): TrackingEvent {
  return { timestamp, location, country, status, description };
}

export const DEMO_SHIPMENT_SEEDS: Array<Omit<Shipment, "created_at" | "updated_at" | "last_checked_at">> = [
  {
    id: "an_post:RA123456785IE",
    tracking_number: "RA123456785IE",
    carrier_code: "an_post",
    carrier_name: "An Post",
    label: "Demo An Post Cork",
    merchant: "Amazon",
    order_id: "403-1122334-5566778",
    status: "in_transit",
    events: [
      event("2026-12-20T08:10:00.000Z", "Dublin", "IE", "info_received", "Electronic information submitted by sender"),
      event("2026-12-21T14:22:00.000Z", "Dublin Port Tunnel Hub", "IE", "in_transit", "Item processed at Dublin hub"),
      event("2026-12-22T06:40:00.000Z", "Cork Mail Centre", "IE", "in_transit", "Arrived at Cork Mail Centre"),
    ],
    eta: "2026-12-23",
    official_url: buildOfficialUrl("an_post", "RA123456785IE"),
    archived: false,
    notes: "Demo shipment for An Post Ireland",
    source: "demo",
  },
  {
    id: "dpd_eu:05221234567890",
    tracking_number: "05221234567890",
    carrier_code: "dpd_eu",
    carrier_name: "DPD EU",
    label: "Demo DPD EU",
    merchant: "Zalando",
    order_id: "ZAL-998877",
    status: "out_for_delivery",
    events: [
      event("2026-12-19T11:00:00.000Z", "Aschaffenburg", "DE", "info_received", "Parcel data received"),
      event("2026-12-20T19:15:00.000Z", "Aschaffenburg", "DE", "in_transit", "Departed sorting centre"),
      event("2026-12-22T07:05:00.000Z", "Cork Depot", "IE", "out_for_delivery", "Out for delivery with DPD courier"),
    ],
    eta: "2026-12-22",
    official_url: buildOfficialUrl("dpd_eu", "05221234567890"),
    archived: false,
    notes: "Demo DPD EU parcel",
    source: "demo",
  },
  {
    id: "correios_br:AA123456785BR",
    tracking_number: "AA123456785BR",
    carrier_code: "correios_br",
    carrier_name: "Correios",
    label: "Demo Correios Brazil",
    merchant: "Mercado Livre",
    order_id: "MLB-44556677",
    status: "customs",
    events: [
      event("2026-12-12T16:00:00.000Z", "Shenzhen", "CN", "info_received", "Objeto postado"),
      event("2026-12-15T03:20:00.000Z", "Curitiba", "BR", "in_transit", "Objeto em trânsito para unidade de tratamento"),
      event("2026-12-18T09:45:00.000Z", "Curitiba", "BR", "customs", "Aguardando pagamento / fiscalização aduaneira"),
    ],
    eta: "2026-12-28",
    official_url: buildOfficialUrl("correios_br", "AA123456785BR"),
    archived: false,
    notes: "Demo Correios S10 parcel",
    source: "demo",
  },
  {
    id: "dhl_express:1234567890",
    tracking_number: "1234567890",
    carrier_code: "dhl_express",
    carrier_name: "DHL Express",
    label: "Demo DHL Express",
    merchant: "Apple",
    order_id: "W123456789",
    status: "delivered",
    events: [
      event("2026-12-16T10:00:00.000Z", "Leipzig", "DE", "info_received", "Shipment information received"),
      event("2026-12-17T21:30:00.000Z", "East Midlands", "GB", "in_transit", "Processed at DHL hub"),
      event("2026-12-18T08:12:00.000Z", "Dublin", "IE", "out_for_delivery", "Courier out for delivery"),
      event("2026-12-18T13:48:00.000Z", "Dublin", "IE", "delivered", "Delivered - signed by M. CARVALHO"),
    ],
    eta: "2026-12-18",
    official_url: buildOfficialUrl("dhl_express", "1234567890"),
    archived: false,
    notes: "Demo DHL Express delivery",
    source: "demo",
  },
];

export const DEMO_PROGRESS_EVENTS: Record<string, TrackingEvent> = {
  "an_post:RA123456785IE": event(
    "2026-12-23T08:05:00.000Z",
    "Cork",
    "IE",
    "out_for_delivery",
    "Out for delivery in Cork",
  ),
  "dpd_eu:05221234567890": event(
    "2026-12-22T15:40:00.000Z",
    "Cork",
    "IE",
    "delivered",
    "Delivered to recipient",
  ),
  "correios_br:AA123456785BR": event(
    "2026-12-23T12:10:00.000Z",
    "São Paulo",
    "BR",
    "in_transit",
    "Objeto encaminhado para São Paulo",
  ),
  "dhl_express:1234567890": event(
    "2026-12-18T13:48:00.000Z",
    "Dublin",
    "IE",
    "delivered",
    "Delivered - signed by M. CARVALHO",
  ),
};
