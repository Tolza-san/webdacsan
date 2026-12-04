import type { BangPhiShip } from "@/lib/tien/phi-ship";

/** "Ship từ …": mức giá nền thấp nhất trong bảng phí (thường là nội tỉnh). */
export const phiShipThapNhat = (bang: BangPhiShip) => Math.min(...Object.values(bang).map((m) => m.giaNen));
