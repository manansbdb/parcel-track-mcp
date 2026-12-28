import { describe, expect, it } from "vitest";
import { extractFromEmail } from "../../src/services/emailExtractor.js";
import { WatchlistService } from "../../src/services/watchlist.js";
import { tempDataDir } from "../helpers.js";

describe("email extractor", () => {
  it("extracts an English Amazon / UPS order email", () => {
    const result = extractFromEmail({
      subject: "Your Amazon order has shipped",
      from: "shipment-tracking@amazon.com",
      body: "Order 403-1122334-5566778 is on the way. UPS tracking number: 1Z999AA10123456784. Track at https://www.ups.com/track?tracknum=1Z999AA10123456784",
    });
    expect(result.merchants).toContain("Amazon");
    expect(result.order_ids).toContain("403-1122334-5566778");
    expect(result.tracking_numbers.map((item) => item.tracking_number)).toContain("1Z999AA10123456784");
    expect(result.tracking_numbers[0]?.carriers[0]?.carrier_code).toBe("ups");
    expect(result.tracking_numbers[0]?.official_url).toContain("ups.com");
  });

  it("extracts a Portuguese Correios email and strips HTML", () => {
    const result = extractFromEmail({
      subject: "Seu pedido foi enviado",
      from: "noreply@mercadolivre.com.br",
      body: `<html><body><p>Olá, seu pedido MLB-44556677 foi postado.</p><p>Código de rastreio: <strong>AA123456785BR</strong></p><script>alert(1)</script></body></html>`,
    });
    expect(result.language_hints).toContain("pt");
    expect(result.merchants).toContain("Mercado Livre");
    expect(result.tracking_numbers.map((item) => item.tracking_number)).toContain("AA123456785BR");
    expect(result.tracking_numbers[0]?.carriers[0]?.carrier_code).toBe("correios_br");
  });

  it("extracts a Spanish Correos email", () => {
    const result = extractFromEmail({
      subject: "Su envío está en camino",
      from: "avisos@correos.es",
      body: "Hola, el número de seguimiento de su paquete es PQ1A2B3C4D5E6F7G. Gracias.",
    });
    expect(result.language_hints).toContain("es");
    expect(result.tracking_numbers.map((item) => item.tracking_number)).toContain("PQ1A2B3C4D5E6F7G");
    expect(result.tracking_numbers[0]?.carriers.some((carrier) => carrier.carrier_code === "correos_es")).toBe(true);
  });

  it("filters phone numbers, dates, prices, and postal codes", () => {
    const result = extractFromEmail({
      subject: "Invoice",
      from: "billing@example.com",
      body: "Phone +353 21 555 0199. Date 2026-12-22. Total €129.99. Eircode A00 FAKE. CEP 00000-000. No tracking code is included.",
    });
    expect(result.tracking_numbers).toHaveLength(0);
  });

  it("auto-saves extracted shipments to the watchlist", () => {
    const watchlist = new WatchlistService(tempDataDir());
    const result = extractFromEmail(
      {
        subject: "An Post dispatch",
        from: "noreply@anpost.com",
        body: "Your parcel tracking number is RA123456785IE.",
        auto_save: true,
      },
      watchlist,
    );
    expect(result.saved_shipments).toHaveLength(1);
    expect(watchlist.findByTracking("RA123456785IE")?.carrier_code).toBe("an_post");
  });
});
