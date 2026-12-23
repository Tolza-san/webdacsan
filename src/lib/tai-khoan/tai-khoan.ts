import { createHash, randomInt } from "node:crypto";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import {
  banGhiDongY,
  donHang,
  phienBanChinhSach,
  session,
  soDiaChi,
  user,
  verification,
} from "@/db/schema";
import type { TrangChinhSach } from "@/lib/chinh-sach";
import { timTinh, timXa } from "@/lib/dia-gioi";
import { xoaHoiThoaiCuaKhach } from "@/lib/hoi-thoai/hoi-thoai";
import { chuanHoaSdt } from "@/lib/sdt";

/** Tài khoản khách (mục 8): đồng ý lần đầu, hồ sơ, Sổ địa chỉ, lịch sử đơn, xoá tài khoản. */

type NguCanh = { ip: string | null; userAgent: string | null; bayGio: Date };

async function phienBanHienHanh(db: Db, trang: TrangChinhSach) {
  const [r] = await db
    .select({ id: phienBanChinhSach.id })
    .from(phienBanChinhSach)
    .where(eq(phienBanChinhSach.trang, trang))
    .orderBy(desc(phienBanChinhSach.soPhienBan))
    .limit(1);
  return r?.id ?? null;
}

// ---------------------------------------------------------------------------
// Đồng ý ở lần đăng nhập đầu
// ---------------------------------------------------------------------------

/**
 * Trạng thái đồng ý của tài khoản (mục 8): "chua" (lần đầu), "can_hoi_lai" (Điều khoản hoặc
 * Chính sách bảo mật đã có phiên bản mới hơn bản khách đồng ý), "ok".
 */
export type TrangThaiDongY = "chua" | "can_hoi_lai" | "ok";

export async function trangThaiDongY(db: Db, userId: string): Promise<TrangThaiDongY> {
  const r = await db
    .select({ loai: banGhiDongY.loai, pb: banGhiDongY.phienBanChinhSachId })
    .from(banGhiDongY)
    .where(and(eq(banGhiDongY.userId, userId), eq(banGhiDongY.dongY, true), inArray(banGhiDongY.loai, ["dieu_khoan_doi_tra", "du_lieu_ca_nhan"])));
  const loai = new Set(r.map((x) => x.loai));
  if (!loai.has("dieu_khoan_doi_tra") || !loai.has("du_lieu_ca_nhan")) return "chua";
  // Đã đồng ý đúng phiên bản hiện hành của từng chính sách chưa (phiên bản null: chưa có chính sách).
  const [pbDieuKhoan, pbBaoMat] = await Promise.all([phienBanHienHanh(db, "dieu_khoan"), phienBanHienHanh(db, "bao_mat")]);
  const daDongYBan = (l: "dieu_khoan_doi_tra" | "du_lieu_ca_nhan", pb: number | null) =>
    pb === null || r.some((x) => x.loai === l && x.pb === pb);
  return daDongYBan("dieu_khoan_doi_tra", pbDieuKhoan) && daDongYBan("du_lieu_ca_nhan", pbBaoMat) ? "ok" : "can_hoi_lai";
}

/** Đã đồng ý phiên bản hiện hành của các chính sách bắt buộc chưa. */
export async function daDongY(db: Db, userId: string): Promise<boolean> {
  return (await trangThaiDongY(db, userId)) === "ok";
}

export async function ghiDongYLanDau(
  db: Db,
  nd: { id: string; email: string },
  dongY: { dieuKhoan: boolean; khuyenMai: boolean },
  ngu: NguCanh,
): Promise<{ ok: true } | { ok: false; loi: string }> {
  // Dùng cho cả lần đầu và khi hỏi lại vì chính sách đổi (lúc hỏi lại không có ô khuyến mãi: khuyenMai = false,
  // không thu hồi đồng ý khuyến mãi cũ; khách bật/tắt ở Hồ sơ).
  if (!dongY.dieuKhoan) return { ok: false, loi: "Bạn cần đồng ý Điều khoản và Chính sách bảo mật để dùng tài khoản." };
  const [u] = await db.select({ sdt: user.sdt }).from(user).where(eq(user.id, nd.id));
  const [pbDieuKhoan, pbBaoMat] = await Promise.all([phienBanHienHanh(db, "dieu_khoan"), phienBanHienHanh(db, "bao_mat")]);
  const chung = { dongY: true, userId: nd.id, email: nd.email, sdt: u?.sdt ?? "", thoiDiem: ngu.bayGio, ip: ngu.ip, userAgent: ngu.userAgent };
  await db.transaction(async (tx) => {
    await tx.insert(banGhiDongY).values([
      { ...chung, loai: "dieu_khoan_doi_tra", phienBanChinhSachId: pbDieuKhoan },
      { ...chung, loai: "du_lieu_ca_nhan", phienBanChinhSachId: pbBaoMat },
      ...(dongY.khuyenMai ? [{ ...chung, loai: "khuyen_mai" as const, phienBanChinhSachId: pbBaoMat }] : []),
    ]);
    if (dongY.khuyenMai) await tx.update(user).set({ nhanKhuyenMai: true, updatedAt: ngu.bayGio }).where(eq(user.id, nd.id));
  });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Hồ sơ
// ---------------------------------------------------------------------------

/** Bật/tắt nhận email khuyến mãi (mục 8): mỗi lần đổi ghi một Bản ghi đồng ý (đồng ý hoặc rút lại). */
export async function datNhanKhuyenMai(db: Db, nd: { id: string; email: string }, bat: boolean, ngu: NguCanh): Promise<void> {
  const [u] = await db.select({ sdt: user.sdt, nhanKhuyenMai: user.nhanKhuyenMai }).from(user).where(eq(user.id, nd.id));
  if (!u || u.nhanKhuyenMai === bat) return;
  const pbBaoMat = await phienBanHienHanh(db, "bao_mat");
  await db.transaction(async (tx) => {
    await tx.insert(banGhiDongY).values({
      loai: "khuyen_mai",
      dongY: bat,
      phienBanChinhSachId: pbBaoMat,
      userId: nd.id,
      email: nd.email,
      sdt: u.sdt ?? "",
      thoiDiem: ngu.bayGio,
      ip: ngu.ip,
      userAgent: ngu.userAgent,
    });
    await tx.update(user).set({ nhanKhuyenMai: bat, updatedAt: ngu.bayGio }).where(eq(user.id, nd.id));
  });
}

export const hoSoSchema = z.object({
  hoTen: z.string().trim().min(2, { error: "Họ tên quá ngắn." }).max(100),
  sdt: z.string().max(20).transform((s, ctx) => {
    if (!s.trim()) return null;
    const so = chuanHoaSdt(s);
    if (!so) {
      ctx.addIssue({ code: "custom", message: "Số điện thoại di động không hợp lệ." });
      return z.NEVER;
    }
    return so;
  }),
});

export async function capNhatHoSo(db: Db, userId: string, dauVao: unknown, bayGio: Date) {
  const kt = hoSoSchema.safeParse(dauVao);
  if (!kt.success) return { ok: false as const, loi: kt.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  await db.update(user).set({ hoTen: kt.data.hoTen, name: kt.data.hoTen, sdt: kt.data.sdt, updatedAt: bayGio }).where(eq(user.id, userId));
  return { ok: true as const };
}

// ---------------------------------------------------------------------------
// Sổ địa chỉ
// ---------------------------------------------------------------------------

export const diaChiSoSchema = z.object({
  nguoiNhan: z.string().trim().min(2, { error: "Vui lòng nhập tên người nhận." }).max(100),
  sdt: z.string().max(20),
  tinhMa: z.string().max(5),
  xaMa: z.string().max(10),
  diaChiChiTiet: z.string().trim().min(5, { error: "Vui lòng nhập số nhà, tên đường." }).max(200),
  macDinh: z.boolean().optional(),
});
export type DiaChiSo = typeof soDiaChi.$inferSelect;

export async function danhSachDiaChi(db: Db, userId: string): Promise<DiaChiSo[]> {
  return db.select().from(soDiaChi).where(eq(soDiaChi.userId, userId)).orderBy(desc(soDiaChi.macDinh), desc(soDiaChi.id));
}

/** Thêm hoặc sửa (khi có `id`). Địa chỉ đầu tiên tự là mặc định; luôn đúng một mặc định. */
export async function luuDiaChi(db: Db, userId: string, dauVao: unknown, bayGio: Date, id?: number) {
  const kt = diaChiSoSchema.safeParse(dauVao);
  if (!kt.success) return { ok: false as const, loi: kt.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  const d = kt.data;
  const sdt = chuanHoaSdt(d.sdt);
  const tinh = timTinh(d.tinhMa);
  const xa = timXa(d.xaMa);
  if (!sdt) return { ok: false as const, loi: "Số điện thoại di động không hợp lệ." };
  if (!tinh || !xa || xa.tinhMa !== tinh.ma) return { ok: false as const, loi: "Địa chỉ không hợp lệ." };

  return db.transaction(async (tx) => {
    const hienCo = await tx.select({ id: soDiaChi.id }).from(soDiaChi).where(eq(soDiaChi.userId, userId));
    if (id !== undefined && !hienCo.some((x) => x.id === id)) return { ok: false as const, loi: "Không tìm thấy địa chỉ." };
    if (id === undefined && hienCo.length >= 20) return { ok: false as const, loi: "Sổ địa chỉ tối đa 20 địa chỉ." };
    const macDinh = d.macDinh || hienCo.length === 0 || (id !== undefined && hienCo.length === 1);
    if (macDinh) await tx.update(soDiaChi).set({ macDinh: false }).where(eq(soDiaChi.userId, userId));
    const giaTri = {
      nguoiNhan: d.nguoiNhan,
      sdt,
      tinhMa: tinh.ma,
      tinhTen: tinh.ten,
      xaMa: xa.ma,
      xaTen: xa.ten,
      diaChiChiTiet: d.diaChiChiTiet,
      capNhatLuc: bayGio,
      ...(macDinh ? { macDinh: true } : {}),
    };
    if (id === undefined) {
      const [r] = await tx.insert(soDiaChi).values({ ...giaTri, userId }).returning({ id: soDiaChi.id });
      return { ok: true as const, id: r.id };
    }
    await tx.update(soDiaChi).set(giaTri).where(and(eq(soDiaChi.id, id), eq(soDiaChi.userId, userId)));
    return { ok: true as const, id };
  });
}

export async function datMacDinh(db: Db, userId: string, id: number) {
  return db.transaction(async (tx) => {
    const [dc] = await tx.select().from(soDiaChi).where(and(eq(soDiaChi.id, id), eq(soDiaChi.userId, userId)));
    if (!dc) return { ok: false as const, loi: "Không tìm thấy địa chỉ." };
    await tx.update(soDiaChi).set({ macDinh: false }).where(eq(soDiaChi.userId, userId));
    await tx.update(soDiaChi).set({ macDinh: true }).where(eq(soDiaChi.id, id));
    return { ok: true as const };
  });
}

/** Xoá; nếu xoá địa chỉ mặc định thì địa chỉ mới nhất còn lại thành mặc định. */
export async function xoaDiaChi(db: Db, userId: string, id: number) {
  return db.transaction(async (tx) => {
    const [dc] = await tx.select().from(soDiaChi).where(and(eq(soDiaChi.id, id), eq(soDiaChi.userId, userId)));
    if (!dc) return { ok: false as const, loi: "Không tìm thấy địa chỉ." };
    await tx.delete(soDiaChi).where(eq(soDiaChi.id, id));
    if (dc.macDinh) {
      const [con] = await tx.select({ id: soDiaChi.id }).from(soDiaChi).where(eq(soDiaChi.userId, userId)).orderBy(desc(soDiaChi.id)).limit(1);
      if (con) await tx.update(soDiaChi).set({ macDinh: true }).where(eq(soDiaChi.id, con.id));
    }
    return { ok: true as const };
  });
}

// ---------------------------------------------------------------------------
// Lịch sử đơn: mọi đơn có email trùng email đã xác minh (kể cả đơn trước khi có tài khoản)
// ---------------------------------------------------------------------------

export async function lichSuDon(db: Db, email: string) {
  return db
    .select({
      maDon: donHang.maDon,
      token: donHang.token,
      taoLuc: donHang.taoLuc,
      tongTien: donHang.tongTien,
      phuongThuc: donHang.phuongThuc,
      trangThaiDon: donHang.trangThaiDon,
      trangThaiThanhToan: donHang.trangThaiThanhToan,
    })
    .from(donHang)
    .where(eq(donHang.email, email.toLowerCase()))
    .orderBy(desc(donHang.taoLuc), desc(donHang.id))
    .limit(200);
}

// ---------------------------------------------------------------------------
// Xoá tài khoản: xác nhận bằng OTP (mục 8)
// ---------------------------------------------------------------------------

const bam = (s: string) => createHash("sha256").update(s).digest("hex");
const dinhDanhXoa = (userId: string) => `xoa-tai-khoan:${userId}`;

/** Tạo mã xác nhận xoá (10 phút). `maCoDinh` dùng ở local ("000000"). Trả mã để gửi email. */
export async function taoMaXoaTaiKhoan(db: Db, userId: string, bayGio: Date, maCoDinh?: string): Promise<string> {
  const ma = maCoDinh ?? String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.delete(verification).where(eq(verification.identifier, dinhDanhXoa(userId)));
  await db.insert(verification).values({
    id: crypto.randomUUID(),
    identifier: dinhDanhXoa(userId),
    value: `${bam(ma)}:0`,
    expiresAt: new Date(bayGio.getTime() + 10 * 60_000),
    createdAt: bayGio,
    updatedAt: bayGio,
  });
  return ma;
}

/**
 * Xác nhận và xoá: tài khoản, phiên, Sổ địa chỉ bị xoá hẳn; đơn cũ giữ nguyên nhưng tách khỏi
 * tài khoản (userId = null). Sai 5 lần thì mã bị huỷ.
 */
export async function xacNhanXoaTaiKhoan(db: Db, userId: string, ma: string, bayGio: Date) {
  const [v] = await db.select().from(verification).where(eq(verification.identifier, dinhDanhXoa(userId)));
  if (!v || v.expiresAt.getTime() < bayGio.getTime()) return { ok: false as const, loi: "Mã đã hết hạn. Vui lòng gửi lại mã." };
  const [hash, soLanSai] = v.value.split(":");
  if (bam(ma.trim()) !== hash) {
    const sai = Number(soLanSai) + 1;
    if (sai >= 5) await db.delete(verification).where(eq(verification.id, v.id));
    else await db.update(verification).set({ value: `${hash}:${sai}`, updatedAt: bayGio }).where(eq(verification.id, v.id));
    return { ok: false as const, loi: sai >= 5 ? "Nhập sai quá 5 lần. Vui lòng gửi lại mã." : "Mã không đúng." };
  }
  await db.transaction(async (tx) => {
    await xoaHoiThoaiCuaKhach(tx, { userId });
    await tx.update(donHang).set({ userId: null }).where(eq(donHang.userId, userId));
    await tx.update(banGhiDongY).set({ userId: null }).where(eq(banGhiDongY.userId, userId));
    await tx.delete(soDiaChi).where(eq(soDiaChi.userId, userId));
    await tx.delete(session).where(eq(session.userId, userId));
    await tx.delete(verification).where(eq(verification.id, v.id));
    await tx.delete(user).where(eq(user.id, userId));
  });
  return { ok: true as const };
}

/** Gắn các đơn chưa có tài khoản (cùng email) vào tài khoản; dùng khi khách đặt hàng lúc đã đăng nhập. */
export async function ganDonVaoTaiKhoan(db: Db, userId: string, email: string) {
  await db.update(donHang).set({ userId }).where(and(eq(donHang.email, email.toLowerCase()), isNull(donHang.userId)));
}
