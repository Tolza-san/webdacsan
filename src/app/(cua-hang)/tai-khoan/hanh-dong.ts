"use server";

import { headers } from "next/headers";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { getAuth } from "@/lib/auth";
import { getEnv } from "@/lib/env";
import { yeuCauKhach } from "@/lib/quyen";
import { duongQuayLaiAnToan, ipTinCay } from "@/lib/tai-khoan/duong-dan";
import { guiEmailMaXoa } from "@/lib/tai-khoan/phien";
import {
  datNhanKhuyenMai,
  capNhatHoSo,
  daDongY,
  datMacDinh,
  ghiDongYLanDau,
  luuDiaChi,
  taoMaXoaTaiKhoan,
  xacNhanXoaTaiKhoan,
  xoaDiaChi,
} from "@/lib/tai-khoan/tai-khoan";

/**
 * Hành động của Tài khoản khách (mục 8). Mỗi hành động gọi yeuCauKhach() trước, kiểm tra đầu vào
 * bằng Zod, và chỉ lấy id người dùng từ phiên (không bao giờ từ trình duyệt).
 */

export type KetQuaForm = { loi: string | null; daLuu?: boolean };

const tick = z.literal("on").optional();

// ---------------------------------------------------------------------------
// Đồng ý lần đầu
// ---------------------------------------------------------------------------

const dongYSchema = z.object({ dieuKhoan: tick, khuyenMai: tick, tiep: z.string().max(500).optional() });

export async function dongYLanDau(_truoc: KetQuaForm, du: FormData): Promise<KetQuaForm> {
  const nd = await yeuCauKhach("/tai-khoan/dong-y");
  const kt = dongYSchema.safeParse({
    dieuKhoan: du.get("dieuKhoan") ?? undefined,
    khuyenMai: du.get("khuyenMai") ?? undefined,
    tiep: du.get("tiep") ?? undefined,
  });
  if (!kt.success) return { loi: "Dữ liệu không hợp lệ." };
  const tiep = duongQuayLaiAnToan(kt.data.tiep);
  const db = getDb();
  // Đã đồng ý rồi (gửi lại form, hai tab): không ghi thêm bản ghi.
  if (!(await daDongY(db, nd.id))) {
    const h = await headers();
    const kq = await ghiDongYLanDau(
      db,
      { id: nd.id, email: nd.email },
      { dieuKhoan: kt.data.dieuKhoan === "on", khuyenMai: kt.data.khuyenMai === "on" },
      { ip: ipTinCay(h), userAgent: h.get("user-agent")?.slice(0, 300) ?? null, bayGio: new Date() },
    );
    if (!kq.ok) return { loi: kq.loi };
  }
  redirect(tiep);
}

// ---------------------------------------------------------------------------
// Hồ sơ
// ---------------------------------------------------------------------------

export async function luuHoSo(_truoc: KetQuaForm, du: FormData): Promise<KetQuaForm> {
  const nd = await yeuCauKhach("/tai-khoan/ho-so");
  const kq = await capNhatHoSo(getDb(), nd.id, { hoTen: String(du.get("hoTen") ?? ""), sdt: String(du.get("sdt") ?? "") }, new Date());
  if (!kq.ok) return { loi: kq.loi };
  refresh();
  return { loi: null, daLuu: true };
}

// ---------------------------------------------------------------------------
// Sổ địa chỉ
// ---------------------------------------------------------------------------

const idSchema = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
type KetQua = { ok: true } | { ok: false; loi: string };

/** Thêm (không có id) hoặc sửa địa chỉ của chính người đang đăng nhập. Nội dung do luuDiaChi kiểm tra bằng Zod. */
export async function luuDiaChiSo(dauVao: unknown, id?: number): Promise<KetQua> {
  const nd = await yeuCauKhach("/tai-khoan/so-dia-chi");
  if (id !== undefined && !idSchema.safeParse(id).success) return { ok: false, loi: "Không tìm thấy địa chỉ." };
  const kq = await luuDiaChi(getDb(), nd.id, dauVao, new Date(), id);
  if (!kq.ok) return kq;
  refresh();
  return { ok: true };
}

export async function datDiaChiMacDinh(id: number): Promise<KetQua> {
  const nd = await yeuCauKhach("/tai-khoan/so-dia-chi");
  if (!idSchema.safeParse(id).success) return { ok: false, loi: "Không tìm thấy địa chỉ." };
  const kq = await datMacDinh(getDb(), nd.id, id);
  if (kq.ok) refresh();
  return kq;
}

export async function xoaDiaChiSo(id: number): Promise<KetQua> {
  const nd = await yeuCauKhach("/tai-khoan/so-dia-chi");
  if (!idSchema.safeParse(id).success) return { ok: false, loi: "Không tìm thấy địa chỉ." };
  const kq = await xoaDiaChi(getDb(), nd.id, id);
  if (kq.ok) refresh();
  return kq;
}

// ---------------------------------------------------------------------------
// Xoá tài khoản (xác nhận bằng mã gửi qua email)
// ---------------------------------------------------------------------------

/** Tạo mã (10 phút) và gửi email sau phản hồi. [P2] giới hạn số lần gửi, nút gửi lại chờ 60 giây. */
export async function guiMaXoaTaiKhoan(): Promise<KetQua> {
  const nd = await yeuCauKhach("/tai-khoan/xoa");
  const ma = await taoMaXoaTaiKhoan(getDb(), nd.id, new Date(), getEnv().APP_ENV === "local" ? "000000" : undefined);
  const email = nd.email;
  after(() => guiEmailMaXoa(email, ma).catch((e) => console.error(JSON.stringify({ su_kien: "ma_xoa_loi", loi: String(e) }))));
  return { ok: true };
}

const maSchema = z.string().trim().regex(/^\d{6}$/, { error: "Mã gồm 6 chữ số." });

export async function xacNhanXoa(_truoc: KetQuaForm, du: FormData): Promise<KetQuaForm> {
  const nd = await yeuCauKhach("/tai-khoan/xoa");
  const kt = maSchema.safeParse(du.get("ma") ?? "");
  if (!kt.success) return { loi: kt.error.issues[0]?.message ?? "Mã không đúng." };
  const kq = await xacNhanXoaTaiKhoan(getDb(), nd.id, kt.data, new Date());
  if (!kq.ok) return { loi: kq.loi };
  // Phiên đã bị xoá trong DB; gọi signOut để xoá cả cookie trên trình duyệt.
  try {
    await getAuth().api.signOut({ headers: await headers() });
  } catch (e) {
    console.error(JSON.stringify({ su_kien: "dang_xuat_sau_xoa_loi", loi: String(e) }));
  }
  console.info(JSON.stringify({ su_kien: "xoa_tai_khoan" }));
  redirect("/tai-khoan/da-xoa");
}

/** Bật/tắt nhận email khuyến mãi (mục 8); ghi Bản ghi đồng ý cho mỗi lần đổi. */
export async function doiNhanKhuyenMai(bat: boolean): Promise<KetQua> {
  const nd = await yeuCauKhach("/tai-khoan/ho-so");
  const h = await headers();
  await datNhanKhuyenMai(getDb(), { id: nd.id, email: nd.email }, bat === true, {
    ip: ipTinCay(h),
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
    bayGio: new Date(),
  });
  refresh(); // vẽ lại Hồ sơ với giá trị mới (công tắc dùng useOptimistic)
  return { ok: true };
}
