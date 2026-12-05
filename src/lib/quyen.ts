import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { getAuth } from "@/lib/auth";
import type { VaiTro } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { trangThaiHaiBuoc, type TrangThaiHaiBuoc } from "@/lib/hai-buoc/hai-buoc";

export type NguoiDungPhien = {
  id: string;
  email: string;
  name: string;
  vaiTro: VaiTro;
  hoTen: string | null;
  sdt: string | null;
  phienId: string;
  /** Phiên này đã qua bước xác minh 2 bước chưa. */
  daXacMinh2Buoc: boolean;
};

/** Người đang đăng nhập (hoặc null). Đọc cookie nên chỉ gọi trong vùng động (<Suspense>). */
export const layNguoiDung = cache(async (): Promise<NguoiDungPhien | null> => {
  const phien = await getAuth().api.getSession({ headers: await headers() });
  if (!phien) return null;
  const u = phien.user as typeof phien.user & { vaiTro?: VaiTro; hoTen?: string | null; sdt?: string | null };
  const s = phien.session as typeof phien.session & { xacMinh2BuocLuc?: Date | null };
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    vaiTro: u.vaiTro ?? "khach",
    hoTen: u.hoTen ?? null,
    sdt: u.sdt ?? null,
    phienId: s.id,
    daXacMinh2Buoc: Boolean(s.xacMinh2BuocLuc),
  };
});

/** Production bắt buộc admin bật xác minh 2 bước; local/preview tùy chọn (để không cản test). */
export function batBuocHaiBuoc(): boolean {
  return getEnv().APP_ENV === "production";
}

export type TinhTrangAdmin =
  | { loai: "chua_dang_nhap" }
  | { loai: "khong_co_quyen" }
  /** Đã bật 2FA nhưng phiên này chưa nhập mã. */
  | { loai: "can_xac_minh"; nd: NguoiDungPhien }
  /** Production: chưa bật 2FA thì phải bật trước khi vào admin. */
  | { loai: "can_cai_dat"; nd: NguoiDungPhien; haiBuoc: TrangThaiHaiBuoc }
  | { loai: "ok"; nd: NguoiDungPhien; haiBuoc: TrangThaiHaiBuoc };

export const tinhTrangAdmin = cache(async (): Promise<TinhTrangAdmin> => {
  const nd = await layNguoiDung();
  if (!nd) return { loai: "chua_dang_nhap" };
  if (nd.vaiTro !== "admin") return { loai: "khong_co_quyen" };
  const haiBuoc = await trangThaiHaiBuoc(getDb(), nd.id);
  if (haiBuoc === "bat" && !nd.daXacMinh2Buoc) return { loai: "can_xac_minh", nd };
  if (haiBuoc !== "bat" && batBuocHaiBuoc()) return { loai: "can_cai_dat", nd, haiBuoc };
  return { loai: "ok", nd, haiBuoc };
});

/**
 * Trang/hành động chỉ dành cho admin (đã qua xác minh 2 bước nếu có). Layout đã kiểm tra, nhưng
 * mỗi trang và mỗi server action vẫn phải gọi lại (layout và trang render song song; action gọi được trực tiếp).
 */
export async function yeuCauAdmin(): Promise<NguoiDungPhien> {
  const tt = await tinhTrangAdmin();
  if (tt.loai === "chua_dang_nhap") redirect("/admin/dang-nhap");
  if (tt.loai === "khong_co_quyen") redirect("/admin/dang-nhap?loi=khong-co-quyen");
  if (tt.loai === "can_xac_minh") redirect("/admin/xac-minh");
  if (tt.loai === "can_cai_dat") redirect("/admin/bat-xac-minh");
  return tt.nd;
}

/** Trang của Tài khoản khách: chưa đăng nhập thì về trang đăng nhập (kèm đường quay lại). */
export async function yeuCauKhach(quayLai = "/tai-khoan"): Promise<NguoiDungPhien> {
  const nd = await layNguoiDung();
  if (!nd) redirect(`/tai-khoan/dang-nhap?tiep=${encodeURIComponent(quayLai)}`);
  return nd;
}
