export type KstIsoString =
  `${number}-${number}-${number}T${number}:${number}:00+09:00`;

// Ipchun timestamps in KST ISO format: YYYY-MM-DDTHH:mm:00+09:00
export const IPCHUN_KST: Record<number, KstIsoString> = {
  1998: "1998-02-04T09:56:00+09:00",
  // TODO: Expand coverage to full 1990-2035 range.
};
