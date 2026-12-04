/** Pending = members minus payers (calculated, never typed). */
export function computePendingMembers<T extends { id: string }>(input: {
  members: T[];
  payerMemberIds: Iterable<string | null | undefined>;
}): T[] {
  const paid = new Set<string>();
  for (const id of input.payerMemberIds) {
    if (id) paid.add(id);
  }
  return input.members.filter((m) => !paid.has(m.id));
}

export function computePendingAmount(input: {
  pendingCount: number;
  standardAmount: number;
  customDues?: number[];
}): number {
  if (input.customDues && input.customDues.length === input.pendingCount) {
    return input.customDues.reduce((a, b) => a + b, 0);
  }
  return input.pendingCount * input.standardAmount;
}
