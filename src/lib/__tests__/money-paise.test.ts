import { describe, expect, it } from "vitest";
import {
  assertPositivePaise,
  duePendingPaise,
  formatPaiseINR,
  paiseToRupeeDecimal,
  rupeesToPaise,
} from "@/lib/money-paise";

describe("money paise", () => {
  it("converts rupees to paise without float", () => {
    expect(rupeesToPaise(1300)).toBe(130000n);
    expect(rupeesToPaise("650.00")).toBe(65000n);
    expect(rupeesToPaise("0.01")).toBe(1n);
  });

  it("rejects amounts that are not whole paise", () => {
    expect(() => rupeesToPaise("1.001")).toThrow(/paise/);
  });

  it("formats en-IN from paise", () => {
    expect(formatPaiseINR(130000n)).toBe("₹1,300.00");
  });

  it("computes pending = due − waived − allocated", () => {
    expect(
      duePendingPaise({
        amountPaise: 130000n,
        waivedPaise: 0n,
        allocatedPaise: 50000n,
      })
    ).toBe(80000n);
    expect(
      duePendingPaise({
        amountPaise: 130000n,
        waivedPaise: 0n,
        allocatedPaise: 130000n,
      })
    ).toBe(0n);
  });

  it("rejects non-positive amounts", () => {
    expect(() => assertPositivePaise(0n)).toThrow();
    expect(paiseToRupeeDecimal(100n).toString()).toBe("1");
  });
});
