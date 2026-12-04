import { describe, expect, it } from "vitest";
import {
  interestDueAfterNextQuarter,
  postQuarterlyInterest,
} from "@/lib/interest";

describe("loan interest", () => {
  it("posts simple interest for 3 months at 2.5%", () => {
    const result = postQuarterlyInterest({
      principal: 10000,
      oldInterest: 20250,
      monthlyRate: 0.025,
      months: 3,
    });
    // 10000 * 0.025 * 3 = 750
    expect(result.posted.toNumber()).toBe(750);
    expect(result.newInterest.toNumber()).toBe(21000);
  });

  it("allows principal 0 with interest still outstanding", () => {
    const next = interestDueAfterNextQuarter({
      principal: 0,
      interestAccrued: 3000,
      monthlyRate: 0.025,
      months: 3,
    });
    expect(next.toNumber()).toBe(3000);
  });
});
