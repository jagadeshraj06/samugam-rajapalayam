/** Display ID: MEM-0001 from numeric memberNo */
export function formatMemberId(memberNo: number | null | undefined): string {
  if (memberNo == null || memberNo <= 0) return "MEM-————";
  return `MEM-${String(memberNo).padStart(4, "0")}`;
}
