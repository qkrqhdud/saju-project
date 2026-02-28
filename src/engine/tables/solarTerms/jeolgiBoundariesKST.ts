import type { KstIsoString } from "@/engine/tables/solarTerms/ipchunKST";

export type JeolgiKey =
  | "IPCHUN"
  | "GYEONGCHIP"
  | "CHEONGMYEONG"
  | "IPHA"
  | "MANGJONG"
  | "SOSEO"
  | "IPCHU"
  | "BAEKRO"
  | "HANRO"
  | "IPDONG"
  | "DAESEOL"
  | "SOHAN";

// Temporary data. Must be replaced with KASI-verified timestamps.
export const JEOLGI_BOUNDARIES_KST: Record<number, Record<JeolgiKey, KstIsoString>> = {
  1998: {
    IPCHUN: "1998-02-04T09:56:00+09:00",
    GYEONGCHIP: "1998-03-06T03:00:00+09:00",
    CHEONGMYEONG: "1998-04-05T08:00:00+09:00",
    IPHA: "1998-05-05T19:00:00+09:00",
    MANGJONG: "1998-06-06T00:00:00+09:00",
    SOSEO: "1998-07-07T11:00:00+09:00",
    IPCHU: "1998-08-07T15:00:00+09:00",
    BAEKRO: "1998-09-07T18:00:00+09:00",
    HANRO: "1998-10-08T09:00:00+09:00",
    IPDONG: "1998-11-07T12:00:00+09:00",
    DAESEOL: "1998-12-07T05:00:00+09:00",
    SOHAN: "1999-01-06T12:00:00+09:00",
  },
  // TODO: Expand full yearly records (target: 1990-2035) with KASI data.
};
