import { describe, expect, it } from "vitest";
import {
  formatReceiptNumber,
  nextReceiptNumber,
} from "@/lib/receipt-number";

describe("receipt numbering", () => {
  it("formats prefix + zero-padded number", () => {
    expect(formatReceiptNumber("R", 1043)).toBe("R-001043");
  });

  it("increments next number", () => {
    expect(nextReceiptNumber(1042)).toBe(1043);
  });
});
