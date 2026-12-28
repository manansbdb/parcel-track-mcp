import { describe, expect, it } from "vitest";
import { createTestClient, parseToolJson } from "../helpers.js";

describe("MCP tools in demo mode", () => {
  it("lists tools, extracts email, tracks demo parcels, and checks updates", async () => {
    const { client, close } = await createTestClient({ demo: true });
    try {
      const tools = await client.listTools();
      const names = tools.tools.map((tool) => tool.name).sort();
      expect(names).toEqual(
        [
          "parcel_add_shipment",
          "parcel_archive_shipment",
          "parcel_check_updates",
          "parcel_detect_carrier",
          "parcel_extract_from_email",
          "parcel_get_status",
          "parcel_list_carriers",
          "parcel_list_shipments",
          "parcel_track",
        ].sort(),
      );

      const extract = parseToolJson(
        await client.callTool({
          name: "parcel_extract_from_email",
          arguments: {
            subject: "Your parcel is on the way",
            from: "noreply@anpost.com",
            body: "An Post tracking number RA123456785IE for Amazon order 403-1122334-5566778.",
            auto_save: false,
          },
        }),
      );
      const extracted = extract.tracking_numbers as Array<{ tracking_number: string }>;
      expect(extracted.some((item) => item.tracking_number === "RA123456785IE")).toBe(true);

      const tracked = parseToolJson(
        await client.callTool({
          name: "parcel_track",
          arguments: { tracking_number: "RA123456785IE", carrier_code: "an_post" },
        }),
      );
      expect(tracked.provider).toBe("demo");
      expect(tracked.status).toBe("in_transit");

      const updates = parseToolJson(
        await client.callTool({
          name: "parcel_check_updates",
          arguments: { tracking_numbers: ["RA123456785IE"] },
        }),
      );
      expect(updates.has_changes).toBe(true);

      const resources = await client.listResources();
      expect(resources.resources.map((resource) => resource.uri)).toEqual(
        expect.arrayContaining(["parcel://carriers", "parcel://watchlist/active", "parcel://status"]),
      );
    } finally {
      await close();
    }
  });
});

describe("MCP tools in local zero-key mode", () => {
  it("adds, lists, tracks locally, and archives a shipment", async () => {
    const { client, close } = await createTestClient({ demo: false });
    try {
      const added = parseToolJson(
        await client.callTool({
          name: "parcel_add_shipment",
          arguments: {
            tracking_number: "1Z999AA10123456784",
            carrier_code: "ups",
            label: "Camera lens",
            merchant: "eBay",
            status: "info_received",
            event_description: "Label created",
            source: "manual",
          },
        }),
      );
      expect(added.created).toBe(true);

      const listed = parseToolJson(
        await client.callTool({
          name: "parcel_list_shipments",
          arguments: { limit: 10, offset: 0 },
        }),
      );
      expect(listed.total).toBe(1);

      const tracked = parseToolJson(
        await client.callTool({
          name: "parcel_track",
          arguments: { tracking_number: "1Z999AA10123456784" },
        }),
      );
      expect(tracked.provider).toBe("local");
      expect(tracked.live).toBe(false);
      expect(String(tracked.official_url)).toContain("ups.com");

      const status = parseToolJson(
        await client.callTool({
          name: "parcel_get_status",
          arguments: {},
        }),
      );
      expect(status.demo).toBe(false);
      expect(status.providers).toEqual(["local"]);

      const archived = parseToolJson(
        await client.callTool({
          name: "parcel_archive_shipment",
          arguments: { tracking_number: "1Z999AA10123456784" },
        }),
      );
      const shipment = archived.shipment as { archived: boolean };
      expect(shipment.archived).toBe(true);
    } finally {
      await close();
    }
  });
});
