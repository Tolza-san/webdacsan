import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { cauHinhCuaHang } from "@/db/schema";
import { timTinh } from "@/lib/dia-gioi";
import { chuanHoaFacebook, chuanHoaZalo } from "@/lib/lien-he-ngoai";

/**
 * Sửa Cấu hình cửa hàng (mục 3.3, màn Cài đặt ở mục 12). Kiểm tra bằng Zod ở server.
 * Nhận số dưới dạng chuỗi (giá trị ô nhập) hoặc số.
 */

// --- Trường dùng chung -------------------------------------------------------

const chu = (toiDa: number) => z.string().trim().max(toiDa, `Tối đa ${toiDa} ký tự.`);
const chuBatBuoc = (toiDa: number) => chu(toiDa).min(1, "Không được để trống.");

/** URL http(s) hoặc đường dẫn trong site ("/…"); rỗng thành null. */
const urlTuyChon = z
  .string()
  .trim()
  .max(500, "Tối đa 500 ký tự.")
  .refine((s) => s === "" || /^\/(?!\/)/.test(s) || /^https?:\/\/[^\s]+$/i.test(s) && URL.canParse(s), {
    message: "Cần là địa chỉ bắt đầu bằng https:// (hoặc đường dẫn /…).",
  })
  .transform((s) => (s === "" ? null : s));

/** Link Zalo/Facebook: chuẩn hoá bằng `chuanHoa`, sai thì báo `thongBao`. */
const lienHeNgoai = (chuanHoa: (s: string) => string | null, thongBao: string) =>
  chu(300).transform((s, ctx) => {
    const kq = chuanHoa(s);
    if (kq === null) {
      ctx.addIssue({ code: "custom", message: thongBao });
      return z.NEVER;
    }
    return kq;
  });

/** Số nguyên ≥ min, từ chuỗi ô nhập hoặc số. */
const soNguyen = (opts: { min: number; boiSo?: number; toiDa?: number; thongBaoToiDa?: string }) =>
  z
    .union([z.number(), z.string()])
    .transform((v, ctx) => {
      const s = typeof v === "number" ? String(v) : v.trim();
      if (s === "" || !/^-?\d+$/.test(s)) {
        ctx.addIssue({ code: "custom", message: "Cần nhập số nguyên." });
        return z.NEVER;
      }
      return Number(s);
    })
    .pipe(
      z
        .number()
        .int()
        .min(opts.min, opts.min === 0 ? "Không được âm." : `Phải lớn hơn hoặc bằng ${opts.min}.`)
        .max(opts.toiDa ?? 1_000_000_000, opts.thongBaoToiDa ?? "Số quá lớn.")
        .refine((n) => !opts.boiSo || n % opts.boiSo === 0, {
          message: `Phải là bội số của ${(opts.boiSo ?? 1).toLocaleString("vi-VN")}.`,
        }),
    );

const tien = soNguyen({ min: 0, boiSo: 1_000, toiDa: 100_000_000 });

// --- Phần "Cửa hàng" ---------------------------------------------------------

export const schemaCuaHang = z.object({
  tenCuaHang: chuBatBuoc(100),
  khauHieu: chu(200),
  phapLyTenChuThe: chu(200),
  phapLyDiaChi: chu(300),
  phapLyNguoiDaiDien: chu(100),
  phapLySoDkkd: chu(50),
  phapLyNgayCapDkkd: chu(10).refine((s) => s === "" || /^\d{2}\/\d{2}\/\d{4}$/.test(s), {
    message: "Nhập theo dạng dd/mm/yyyy.",
  }),
  phapLyNoiCapDkkd: chu(200),
  phapLyMst: chu(20),
  phapLySdt: chu(20),
  phapLyEmail: chu(200).refine((s) => s === "" || z.email().safeParse(s).success, { message: "Email không hợp lệ." }),
  phapLyLinkThongBao: urlTuyChon,
  phapLyAnhThongBao: urlTuyChon,
  nhanDon: z.boolean(),
  thongBaoTatNhanDon: chuBatBuoc(200),
  batChat: z.boolean(),
  lienHeZalo: lienHeNgoai(chuanHoaZalo, "Nhập SĐT Zalo hoặc link zalo.me/…"),
  lienHeFacebook: lienHeNgoai(chuanHoaFacebook, "Nhập link facebook.com/… hoặc m.me/…"),
  nguongSapHet: soNguyen({ min: 0, toiDa: 100_000 }),
});

// --- Phần "Phí ship" ---------------------------------------------------------

const mucPhi = z.object({ giaNen: tien, giaMoi500g: tien });

const phiShipChung = z.object({
  tinhGuiMa: z.string().refine((ma) => timTinh(ma) !== undefined, { message: "Tỉnh không hợp lệ." }),
  bangPhiShip: z.object({ noi_tinh: mucPhi, noi_mien: mucPhi, lien_mien: mucPhi }),
  canNangDongGoiGram: soNguyen({ min: 0, toiDa: 100_000 }),
  gioiHanCanNangGram: soNguyen({ min: 1, toiDa: 1_000_000 }),
});

/** Tắt miễn phí ship thì ngưỡng lưu null (bỏ qua ô ngưỡng); bật thì ngưỡng bắt buộc. */
export const schemaPhiShip = z
  .discriminatedUnion("tatMienPhi", [
    phiShipChung.extend({
      tatMienPhi: z.literal(true),
      nguongMienPhi: z.union([z.number(), z.string()]).optional().transform(() => null),
    }),
    phiShipChung.extend({ tatMienPhi: z.literal(false), nguongMienPhi: tien }),
  ])
  .transform((v) => {
    const conLai: Omit<typeof v, "tatMienPhi"> & { tatMienPhi?: boolean } = { ...v };
    delete conLai.tatMienPhi;
    return conLai;
  });

// --- Phần "Thanh toán" (mục 6.1) -------------------------------------------------

/**
 * Tài khoản nhận tiền VietQR và Hạn thanh toán. Đơn đang chờ giữ bản sao tài khoản riêng,
 * nên đổi ở đây không ảnh hưởng QR của các đơn đã đặt.
 */
export const schemaThanhToan = z.object({
  nganHangBin: z.string().trim().regex(/^\d{6}$/, "Mã BIN gồm đúng 6 chữ số."),
  nganHangTen: chuBatBuoc(100),
  soTaiKhoan: z
    .string()
    .transform((s) => s.replace(/\s+/g, ""))
    .pipe(
      z
        .string()
        .min(1, "Không được để trống.")
        .max(19, "Tối đa 19 ký tự.")
        .regex(/^[A-Za-z0-9]+$/, "Chỉ gồm chữ số và chữ cái, không dấu cách hay ký tự khác."),
    ),
  tenChuTaiKhoan: chuBatBuoc(100).transform((s) => s.replace(/\s+/g, " ").toLocaleUpperCase("vi-VN")),
  hanThanhToanGio: soNguyen({ min: 1, toiDa: 168, thongBaoToiDa: "Tối đa 168 giờ (7 ngày)." }),
});

export type NhapCuaHang = z.input<typeof schemaCuaHang>;
export type NhapPhiShip = z.input<typeof schemaPhiShip>;
export type NhapThanhToan = z.input<typeof schemaThanhToan>;
export type PhanCauHinh = "cua_hang" | "phi_ship" | "thanh_toan";
export type NhapTheoPhan = { cua_hang: NhapCuaHang; phi_ship: NhapPhiShip; thanh_toan: NhapThanhToan };

const SCHEMA_THEO_PHAN = { cua_hang: schemaCuaHang, phi_ship: schemaPhiShip, thanh_toan: schemaThanhToan } as const;

/** Lỗi theo đường dẫn trường ("bangPhiShip.noi_tinh.giaNen"), mỗi trường một thông báo. */
export type LoiTruong = Record<string, string>;
/** `nhacBoCongThuong`: vừa sửa thông tin ĐKKD khi website đã thông báo, cần sửa thông báo trong 20 ngày làm việc. */
export type KetQuaCapNhat = { ok: true; nhacBoCongThuong?: boolean } | { ok: false; loi: LoiTruong };

/** Thông tin pháp lý phải đủ trước khi bật Nhận đơn (mục 10.1, footer mục 10.6). */
export const TRUONG_PHAP_LY_BAT_BUOC = [
  "phapLyTenChuThe",
  "phapLyDiaChi",
  "phapLyNguoiDaiDien",
  "phapLySoDkkd",
  "phapLyNgayCapDkkd",
  "phapLyNoiCapDkkd",
  "phapLyMst",
  "phapLySdt",
  "phapLyEmail",
] as const;

/** Thông tin đăng ký kinh doanh: đổi một trong các trường này thì phải sửa thông báo website với Bộ Công Thương. */
const TRUONG_DKKD = [
  "phapLyTenChuThe",
  "phapLyDiaChi",
  "phapLyNguoiDaiDien",
  "phapLySoDkkd",
  "phapLyNgayCapDkkd",
  "phapLyNoiCapDkkd",
  "phapLyMst",
] as const;

/**
 * Điều kiện bật Nhận đơn (mục 10.1): đủ thông tin pháp lý; ở production còn phải có link
 * "Đã thông báo Bộ Công Thương" (website đã được xác nhận thông báo). Trả lỗi theo trường.
 */
export function loiBatNhanDon(
  v: Record<(typeof TRUONG_PHAP_LY_BAT_BUOC)[number], string> & { phapLyLinkThongBao: string | null },
  canThongBaoWebsite: boolean,
): LoiTruong {
  const loi: LoiTruong = {};
  for (const k of TRUONG_PHAP_LY_BAT_BUOC) if (!v[k].trim()) loi[k] = "Bắt buộc trước khi bật Nhận đơn.";
  if (canThongBaoWebsite && !v.phapLyLinkThongBao) {
    loi.phapLyLinkThongBao = "Bắt buộc trước khi bật Nhận đơn: chỉ bật sau khi website được xác nhận thông báo.";
  }
  if (Object.keys(loi).length > 0) loi.nhanDon = "Chưa bật được Nhận đơn: điền đủ các ô báo lỗi ở phần Pháp lý.";
  return loi;
}

function gomLoi(error: z.ZodError): LoiTruong {
  const loi: LoiTruong = {};
  for (const issue of error.issues) {
    const khoa = issue.path.join(".") || "_";
    loi[khoa] ??= issue.message;
  }
  return loi;
}

/**
 * `canThongBaoWebsite`: production, bật Nhận đơn cần link thông báo website (mục 10.1).
 * Tên miền nằm ở biến môi trường APP_URL, không sửa trong admin, nên chỉ nhắc khi đổi ĐKKD.
 */
export async function capNhatCauHinh<P extends PhanCauHinh>(
  db: Db,
  phan: P,
  input: NhapTheoPhan[P],
  opts: { canThongBaoWebsite?: boolean } = {},
): Promise<KetQuaCapNhat> {
  const kq = SCHEMA_THEO_PHAN[phan].safeParse(input);
  if (!kq.success) return { ok: false, loi: gomLoi(kq.error) };

  let nhacBoCongThuong = false;
  if (phan === "cua_hang") {
    const v = kq.data as z.output<typeof schemaCuaHang>;
    if (v.nhanDon) {
      const loi = loiBatNhanDon(v, opts.canThongBaoWebsite ?? false);
      if (Object.keys(loi).length > 0) return { ok: false, loi };
    }
    const [cu] = await db.select().from(cauHinhCuaHang).where(eq(cauHinhCuaHang.id, 1));
    nhacBoCongThuong = Boolean(cu?.phapLyLinkThongBao) && TRUONG_DKKD.some((k) => cu[k] !== v[k]);
  }

  const daCapNhat = await db
    .update(cauHinhCuaHang)
    .set({ ...kq.data, capNhatLuc: new Date() })
    .where(eq(cauHinhCuaHang.id, 1))
    .returning({ id: cauHinhCuaHang.id });
  if (daCapNhat.length === 0) return { ok: false, loi: { _: "Chưa có Cấu hình cửa hàng trong DB (chạy pnpm db:seed)." } };
  return nhacBoCongThuong ? { ok: true, nhacBoCongThuong } : { ok: true };
}
