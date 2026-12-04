export function formatReceiptNumber(prefix: string, number: number): string {
  return `${prefix}-${String(number).padStart(6, "0")}`;
}

export function nextReceiptNumber(current: number): number {
  return current + 1;
}
