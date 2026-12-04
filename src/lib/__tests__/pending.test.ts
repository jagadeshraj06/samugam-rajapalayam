import { describe, expect, it } from "vitest";
import {
  computePendingAmount,
  computePendingMembers,
} from "@/lib/tax-pending";

describe("tax pending", () => {
  it("pending = members minus payers", () => {
    const members = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const pending = computePendingMembers({
      members,
      payerMemberIds: ["a", null, "c"],
    });
    expect(pending.map((m) => m.id)).toEqual(["b"]);
  });

  it("pending amount uses standard rate", () => {
    expect(
      computePendingAmount({ pendingCount: 31, standardAmount: 1300 })
    ).toBe(40300);
  });
});
