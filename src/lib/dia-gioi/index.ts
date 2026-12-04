import duLieu from "@/data/dia-gioi.json";

/**
 * Địa giới hành chính 2 cấp (34 tỉnh → phường/xã/đặc khu) theo danh mục NSO,
 * sinh bởi `pnpm data:dia-gioi`. Không dùng API riêng của Node để dùng được ở client.
 */

export const MIEN = ["bac", "trung", "nam"] as const;
export type Mien = (typeof MIEN)[number];

export type Tinh = { ma: string; ten: string };
export type Xa = { ma: string; ten: string; tinhMa: string };

type DuLieuDiaGioi = {
  tinh: { ma: string; ten: string; xa: { ma: string; ten: string }[] }[];
};

const { tinh: TINH } = duLieu as DuLieuDiaGioi;

const DANH_SACH_TINH: Tinh[] = TINH.map(({ ma, ten }) => ({ ma, ten }));
const TINH_THEO_MA = new Map(DANH_SACH_TINH.map((t) => [t.ma, t]));
const XA_THEO_TINH = new Map<string, Xa[]>(
  TINH.map((t) => [t.ma, t.xa.map((x) => ({ ma: x.ma, ten: x.ten, tinhMa: t.ma }))]),
);
const XA_THEO_MA = new Map<string, Xa>(
  [...XA_THEO_TINH.values()].flat().map((x) => [x.ma, x]),
);

/** Bảng 34 tỉnh → Miền, cách chia thông dụng, không ngoại lệ (đặc tả 4.2). */
export const MIEN_CUA_TINH: Record<string, Mien> = {
  // Bắc (15)
  "01": "bac", // Hà Nội
  "04": "bac", // Cao Bằng
  "08": "bac", // Tuyên Quang
  "11": "bac", // Điện Biên
  "12": "bac", // Lai Châu
  "14": "bac", // Sơn La
  "15": "bac", // Lào Cai
  "19": "bac", // Thái Nguyên
  "20": "bac", // Lạng Sơn
  "22": "bac", // Quảng Ninh
  "24": "bac", // Bắc Ninh
  "25": "bac", // Phú Thọ
  "31": "bac", // Hải Phòng
  "33": "bac", // Hưng Yên
  "37": "bac", // Ninh Bình
  // Trung (11)
  "38": "trung", // Thanh Hóa
  "40": "trung", // Nghệ An
  "42": "trung", // Hà Tĩnh
  "44": "trung", // Quảng Trị
  "46": "trung", // Huế
  "48": "trung", // Đà Nẵng
  "51": "trung", // Quảng Ngãi
  "52": "trung", // Gia Lai
  "56": "trung", // Khánh Hòa
  "66": "trung", // Đắk Lắk
  "68": "trung", // Lâm Đồng
  // Nam (8)
  "75": "nam", // Đồng Nai
  "79": "nam", // TP. Hồ Chí Minh
  "80": "nam", // Tây Ninh
  "82": "nam", // Đồng Tháp
  "86": "nam", // Vĩnh Long
  "91": "nam", // An Giang
  "92": "nam", // Cần Thơ
  "96": "nam", // Cà Mau
};

/** Danh sách 34 tỉnh, sắp theo mã. */
export function danhSachTinh(): Tinh[] {
  return DANH_SACH_TINH.map((t) => ({ ...t }));
}

/** Phường/xã/đặc khu của một tỉnh, sắp theo mã; tỉnh không tồn tại thì trả về []. */
export function danhSachXa(tinhMa: string): Xa[] {
  return (XA_THEO_TINH.get(tinhMa) ?? []).map((x) => ({ ...x }));
}

export function timTinh(ma: string): Tinh | undefined {
  const t = TINH_THEO_MA.get(ma);
  return t && { ...t };
}

export function timXa(ma: string): Xa | undefined {
  const x = XA_THEO_MA.get(ma);
  return x && { ...x };
}

/** Miền của một tỉnh; ném lỗi nếu mã tỉnh không có trong bảng. */
export function mienCuaTinh(tinhMa: string): Mien {
  const mien = Object.hasOwn(MIEN_CUA_TINH, tinhMa) ? MIEN_CUA_TINH[tinhMa] : undefined;
  if (!mien) throw new Error(`Mã tỉnh không hợp lệ: ${tinhMa}`);
  return mien;
}
