import { createCipheriv, createDecipheriv, createHash, randomBytes, randomInt } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { session, xacMinhHaiBuoc } from "@/db/schema";
import { dinhDangCho, thuLuot } from "@/lib/gioi-han/tan-suat";
import { kiemTraTotp, taoKhoaTotp } from "./totp";

/**
 * Xác minh 2 bước bằng app TOTP cho admin (mục 8). Không phụ thuộc Next.js để test được;
 * `khoaBiMat` (BETTER_AUTH_SECRET) dùng để mã hoá khoá TOTP khi lưu.
 */

/** Nhập mã (TOTP hoặc dự phòng) tối đa 5 lần/15 phút mỗi tài khoản. Luôn bật: chống dò mã 6 số. */
const LUAT_NHAP_MA = { toiDa: 5, cuaSoGiay: 15 * 60 };
const SO_MA_DU_PHONG = 10;

// --- Mã hoá khoá TOTP (AES-256-GCM) -------------------------------------------

const khoaAes = (khoaBiMat: string) => createHash("sha256").update(`xac-minh-hai-buoc:${khoaBiMat}`).digest();

export function maHoa(ro: string, khoaBiMat: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", khoaAes(khoaBiMat), iv);
  const ma = Buffer.concat([c.update(ro, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), ma].map((b) => b.toString("base64url")).join(".");
}

export function giaiMa(chuoi: string, khoaBiMat: string): string {
  const [iv, tag, ma] = chuoi.split(".").map((p) => Buffer.from(p, "base64url"));
  const d = createDecipheriv("aes-256-gcm", khoaAes(khoaBiMat), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ma), d.final()]).toString("utf8");
}

// --- Mã dự phòng -----------------------------------------------------------------

const BANG_MA = "abcdefghjkmnpqrstuvwxyz23456789"; // bỏ i, l, o, 0, 1 dễ nhầm
const bam = (ma: string) => createHash("sha256").update(ma.toLowerCase().replace(/[\s-]/g, "")).digest("hex");

function taoMaDuPhong(): string[] {
  return Array.from({ length: SO_MA_DU_PHONG }, () => {
    const s = Array.from({ length: 8 }, () => BANG_MA[randomInt(BANG_MA.length)]).join("");
    return `${s.slice(0, 4)}-${s.slice(4)}`;
  });
}

// --- Trạng thái và các bước ------------------------------------------------------------

export type TrangThaiHaiBuoc = "tat" | "dang_cai" | "bat";

export async function trangThaiHaiBuoc(db: Db, userId: string): Promise<TrangThaiHaiBuoc> {
  const [r] = await db.select({ batLuc: xacMinhHaiBuoc.batLuc }).from(xacMinhHaiBuoc).where(eq(xacMinhHaiBuoc.userId, userId));
  return !r ? "tat" : r.batLuc ? "bat" : "dang_cai";
}

/** Bắt đầu cài: tạo khoá mới (thay khoá đang cài dở). Đã bật rồi thì phải tắt trước. */
export async function batDauCaiDat(db: Db, userId: string, khoaBiMat: string): Promise<{ ok: true; khoa: string } | { ok: false; loi: string }> {
  if ((await trangThaiHaiBuoc(db, userId)) === "bat") return { ok: false, loi: "Xác minh 2 bước đang bật." };
  const khoa = taoKhoaTotp();
  const khoaMaHoa = maHoa(khoa, khoaBiMat);
  await db
    .insert(xacMinhHaiBuoc)
    .values({ userId, khoaMaHoa })
    .onConflictDoUpdate({ target: xacMinhHaiBuoc.userId, set: { khoaMaHoa, maDuPhong: [], buocCuoi: -1, batLuc: null } });
  return { ok: true, khoa };
}

async function demLanNhap(db: Db, userId: string, bayGio: Date): Promise<string | null> {
  const kq = await thuLuot(db, [{ khoa: `hai-buoc:${userId}`, luat: LUAT_NHAP_MA }], bayGio);
  return kq.ok ? null : `Bạn đã nhập mã nhiều lần. Vui lòng thử lại sau ${dinhDangCho(kq.thuLaiSauGiay)}.`;
}

/** Nhập mã đầu tiên từ app để xác nhận đã quét đúng; bật và trả 10 mã dự phòng (chỉ hiện một lần). */
export async function xacNhanCaiDat(
  db: Db,
  userId: string,
  ma: string,
  bayGio: Date,
  khoaBiMat: string,
): Promise<{ ok: true; maDuPhong: string[] } | { ok: false; loi: string }> {
  const [r] = await db.select().from(xacMinhHaiBuoc).where(eq(xacMinhHaiBuoc.userId, userId));
  if (!r || r.batLuc) return { ok: false, loi: "Chưa bắt đầu cài đặt, vui lòng tải lại trang." };
  const chan = await demLanNhap(db, userId, bayGio);
  if (chan) return { ok: false, loi: chan };
  const buoc = kiemTraTotp(giaiMa(r.khoaMaHoa, khoaBiMat), ma.trim(), bayGio);
  if (buoc === null) return { ok: false, loi: "Mã không đúng. Kiểm tra giờ trên điện thoại và thử mã mới." };
  const maDuPhong = taoMaDuPhong();
  await db
    .update(xacMinhHaiBuoc)
    .set({ batLuc: bayGio, buocCuoi: buoc, maDuPhong: maDuPhong.map(bam) })
    .where(eq(xacMinhHaiBuoc.userId, userId));
  return { ok: true, maDuPhong };
}

/** Kiểm mã khi đăng nhập (hoặc trước khi tắt): mã 6 số từ app, hoặc một mã dự phòng (dùng xong là hết). */
export async function xacMinhMa(
  db: Db,
  userId: string,
  ma: string,
  bayGio: Date,
  khoaBiMat: string,
): Promise<{ ok: true; dungMaDuPhong: boolean; conMaDuPhong: number } | { ok: false; loi: string }> {
  const [r] = await db.select().from(xacMinhHaiBuoc).where(eq(xacMinhHaiBuoc.userId, userId));
  if (!r?.batLuc) return { ok: false, loi: "Tài khoản chưa bật xác minh 2 bước." };
  const chan = await demLanNhap(db, userId, bayGio);
  if (chan) return { ok: false, loi: chan };

  const sach = ma.trim();
  if (/^\d{6}$/.test(sach)) {
    const buoc = kiemTraTotp(giaiMa(r.khoaMaHoa, khoaBiMat), sach, bayGio, r.buocCuoi);
    if (buoc === null) return { ok: false, loi: "Mã không đúng hoặc đã dùng. Vui lòng nhập mã mới trong app." };
    await db.update(xacMinhHaiBuoc).set({ buocCuoi: buoc }).where(eq(xacMinhHaiBuoc.userId, userId));
    return { ok: true, dungMaDuPhong: false, conMaDuPhong: r.maDuPhong.length };
  }
  const h = bam(sach);
  if (!r.maDuPhong.includes(h)) return { ok: false, loi: "Mã không đúng." };
  const conLai = r.maDuPhong.filter((x) => x !== h);
  await db.update(xacMinhHaiBuoc).set({ maDuPhong: conLai }).where(eq(xacMinhHaiBuoc.userId, userId));
  return { ok: true, dungMaDuPhong: true, conMaDuPhong: conLai.length };
}

/** Tắt (hoặc gỡ khi gỡ quyền admin). Các phiên đã xác minh vẫn còn hiệu lực tới khi đăng xuất. */
export async function tatHaiBuoc(db: Db, userId: string): Promise<void> {
  await db.delete(xacMinhHaiBuoc).where(eq(xacMinhHaiBuoc.userId, userId));
}

/** Đánh dấu phiên đã qua bước 2. */
export async function danhDauPhienDaXacMinh(db: Db, phienId: string, bayGio: Date): Promise<void> {
  await db.update(session).set({ xacMinh2BuocLuc: bayGio }).where(eq(session.id, phienId));
}
