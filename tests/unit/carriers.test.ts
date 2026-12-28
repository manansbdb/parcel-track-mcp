import { describe, expect, it } from "vitest";
import { CARRIERS, getCarrierByCode } from "../../src/data/carriers.js";
import { detectCarriers } from "../../src/services/carrierDetector.js";

describe("carrier registry and detection", () => {
  it("covers Europe, South America, and global couriers", () => {
    const codes = CARRIERS.map((carrier) => carrier.code);
    for (const required of [
      "an_post",
      "dpd_ie",
      "dpd_eu",
      "gls",
      "fastway_ie",
      "royal_mail",
      "evri",
      "ctt",
      "correos_es",
      "la_poste",
      "postnl",
      "bpost",
      "dhl_paket",
      "poste_italiane",
      "inpost_pl",
      "poczta_polska",
      "postnord",
      "swiss_post",
      "austrian_post",
      "correios_br",
      "jadlog",
      "loggi",
      "mercado_envios",
      "correo_argentino",
      "andreani",
      "chilexpress",
      "correos_chile",
      "servientrega",
      "472",
      "serpost",
      "correo_uruguayo",
      "dhl_express",
      "ups",
      "fedex",
      "tnt",
      "usps",
      "cainiao",
      "fourpx",
      "yanwen",
      "yunexpress",
    ]) {
      expect(codes).toContain(required);
    }
    expect(getCarrierByCode("an_post")?.countries).toContain("IE");
  });

  it("detects An Post, DPD, UPS, DHL, and Correios formats", () => {
    expect(detectCarriers({ tracking_number: "RA123456785IE" })[0]?.carrier_code).toBe("an_post");
    expect(detectCarriers({ tracking_number: "1Z999AA10123456784" })[0]?.carrier_code).toBe("ups");
    expect(detectCarriers({ tracking_number: "AA123456785BR" })[0]?.carrier_code).toBe("correios_br");
    expect(
      detectCarriers({
        tracking_number: "05221234567890",
        sender: "noreply@dpd.ie",
        text: "Your DPD Ireland parcel",
      })[0]?.carrier_code,
    ).toBe("dpd_ie");
    expect(
      detectCarriers({
        tracking_number: "1234567890",
        sender: "tracking@dhl.com",
        text: "DHL Express shipment",
      })[0]?.carrier_code,
    ).toBe("dhl_express");
  });
});
