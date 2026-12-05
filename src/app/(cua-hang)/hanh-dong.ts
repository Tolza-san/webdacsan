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
import { gioiHanBat } from "@/lib/gioi-han/tan-suat";
import { notify } from "@/lib/thong-bao/notify";
import { layNguoiDung } from "@/lib/quyen";
import { ipTinCay } from "@/lib/tai-khoan/duong-dan";
import { danhSachDiaChi, luuDiaChi } from "@/lib/tai-khoan/tai-khoan";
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

export async function layThongTinThanhToan() {
  const nd = await layNguoiDung();
  if (!nd) return null;
  const so = await danhSachDiaChi(getDb(), nd.id);
  return {
    email: nd.email,
    hoTen: nd.hoTen ?? "",
    sdt: nd.sdt ?? "",
    soDiaChi: so.map(({ id, nguoiNhan, sdt, tinhMa, tinhTen, xaMa, xaTen, diaChiChiTiet, macDinh }) => ({
      id, nguoiNhan, sdt, tinhMa, tinhTen, xaMa, xaTen, diaChiChiTiet, macDinh,
    })),
  };
}

export async function datDonHang(input: DatDonInput & { luuVaoSo?: boolean }): Promise<KetQuaDatDon> {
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
  // Đã đăng nhập: gắn đơn vào tài khoản; email của đơn khoá theo email tài khoản (mục 8).
  const nd = await layNguoiDung();
  const { luuVaoSo, ...dauVao } = input;
  if (nd && dauVao.nguoiNhan) dauVao.nguoiNhan = { ...dauVao.nguoiNhan, email: nd.email };
  const kq = await datDon(dauVao, {
    db,
    bayGio: new Date(),
    ip: ipTinCay(h),
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
    userId: nd?.id ?? null,
    gioiHan: gioiHanBat(getEnv()),
  });
  if (kq.ok && nd && luuVaoSo) {
    // "Lưu vào sổ địa chỉ" (mặc định bật khi nhập địa chỉ mới); bỏ qua nếu sổ đã có địa chỉ y hệt.
    const so = await danhSachDiaChi(db, nd.id);
    const d = dauVao.diaChi;
    const trung = so.some((x) => x.tinhMa === d.tinhMa && x.xaMa === d.xaMa && x.diaChiChiTiet === d.diaChiChiTiet.trim());
    if (!trung) {
      await luuDiaChi(db, nd.id, { nguoiNhan: dauVao.nguoiNhan.hoTen, sdt: dauVao.nguoiNhan.sdt, tinhMa: d.tinhMa, xaMa: d.xaMa, diaChiChiTiet: d.diaChiChiTiet }, new Date());
    }
  }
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
