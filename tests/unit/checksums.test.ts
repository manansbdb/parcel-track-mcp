import { describe, expect, it } from "vitest";
import {
  isValidS10,
  isValidUps,
  s10CheckDigit,
  upsCheckDigit,
} from "../../src/utils/checksums.js";

describe("checksums", () => {
  it("computes the UPU S10 check digit used by Correios and An Post", () => {
    expect(s10CheckDigit("12345678")).toBe(5);
    expect(isValidS10("AA123456785BR")).toBe(true);
    expect(isValidS10("RA123456785IE")).toBe(true);
    expect(isValidS10("AA123456780BR")).toBe(false);
  });

  it("validates the UPS 1Z check digit", () => {
    expect(upsCheckDigit("999AA1012345678")).toBe(4);
    expect(isValidUps("1Z999AA10123456784")).toBe(true);
    expect(isValidUps("1Z999AA10123456785")).toBe(false);
  });
});
