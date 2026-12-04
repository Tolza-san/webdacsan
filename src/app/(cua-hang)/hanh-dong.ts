"use server";

import { revalidateTag, updateTag } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { getDb } from "@/db";
import { danhSachXa, timTinh } from "@/lib/dia-gioi";
import { datDon, type KetQuaDatDon } from "@/lib/dat-don/dat-don";
import type { DatDonInput } from "@/lib/dat-don/dau-vao";
import { gioSchema } from "@/lib/dat-don/gio";
import { sdtDaDungMa, timMaGiamGia } from "@/lib/dat-don/ma-giam-gia";
import { tinhXemLai, type MaApDung, type XemLai } from "@/lib/dat-don/xem-lai";
import { chuanHoaSdt } from "@/lib/sdt";
import { layCauHinh, layDanhMucHang, TAG } from "@/lib/doc-du-lieu";
import { getEnv } from "@/lib/env";
import { notify } from "@/lib/thong-bao/notify";
import { quetDonQuaHan } from "@/lib/don-hang/thao-tac";

/** Định giá giỏ (và phí ship nếu đã chọn tỉnh) cho ngăn kéo giỏ, trang giỏ, trang thanh toán. */
export async function xemGio(gioTho: unknown, tinhMa: string | null, maNhap?: string, sdtNhap?: string): Promise<XemLai> {
  const gio = gioSchema.safeParse(gioTho);
  if (!gio.success) return { dong: [], loi: [], tienHang: 0, tien: null, matMienPhiShip: false };
  const [dm, cauHinh] = await Promise.all([layDanhMucHang(), layCauHinh()]);
  // Mã giảm giá đọc thẳng DB (lượt dùng đổi liên tục, không cache).
  let maApDung: MaApDung = null;
  const maChu = maNhap?.slice(0, 30).trim();
  if (maChu) {
    const db = getDb();
    const ma = await timMaGiamGia(db, maChu);
    const sdt = sdtNhap ? chuanHoaSdt(sdtNhap) : null;
    maApDung = { ma, sdtDaDung: ma && sdt ? await sdtDaDungMa(db, sdt, ma.ma) : false };
  }
  return tinhXemLai(dm, cauHinh, gio.data, tinhMa && timTinh(tinhMa) ? tinhMa : null, new Date(), maApDung);
}

/** Phường/Xã của một tỉnh, cho combobox (không gửi cả 3.321 dòng xuống trình duyệt). */
export async function layXa(tinhMa: string) {
  return danhSachXa(tinhMa).map(({ ma, ten }) => ({ ma, ten }));
}

/**
 * IP lưu trong Bản ghi đồng ý. Không lấy phần tử đầu của x-forwarded-for (khách tự đặt được):
 * ưu tiên header do nền tảng ghi (Vercel), rồi phần tử cuối do proxy gần nhất thêm vào.
 */
function ipTinCay(h: Headers): string | null {
  const ip =
    h.get("x-vercel-forwarded-for") ??
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ??
    null;
  return ip ? ip.slice(0, 45) : null;
}

export async function datDonHang(input: DatDonInput): Promise<KetQuaDatDon> {
  const h = await headers();
  const db = getDb();
  // Quét đơn quá hạn trước (mục 5.4) để gửi được email "Đã huỷ" cho các đơn đó.
  const daHuy = await quetDonQuaHan(db, new Date());
  if (daHuy.length > 0) {
    revalidateTag(TAG.danhMucHang, "max");
    after(async () => {
      for (const id of daHuy) await notify("huy_qua_han", id, { db, env: getEnv() });
    });
  }
  const kq = await datDon(input, {
    db,
    bayGio: new Date(),
    ip: ipTinCay(h),
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
    userId: null, // Tài khoản khách: bước 8
  });
  // Có thay đổi so với lúc khách xem lại (giá, tồn kho…): cache danh mục hàng có thể đang cũ,
  // nên cho hết hạn ngay để lần tính lại tóm tắt đọc số liệu mới.
  if (!kq.ok && kq.loi === "can_xem_lai") updateTag(TAG.danhMucHang);
  if (kq.ok) {
    console.info(JSON.stringify({ su_kien: "tao_don", maDon: kq.maDon, donId: kq.donId }));
    // Tồn kho đã đổi: làm mới danh mục hàng (máy chủ kiểm tra lại tồn kho mỗi lần đặt).
    revalidateTag(TAG.danhMucHang, "max");
    const donId = kq.donId;
    after(() => notify("don_moi", donId, { db, env: getEnv() }));
  }
  return kq;
}
