import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import type { VaiTro } from "@/db/schema";

export type NguoiDungPhien = { id: string; email: string; name: string; vaiTro: VaiTro; hoTen: string | null; sdt: string | null };

/** Người đang đăng nhập (hoặc null). Đọc cookie nên chỉ gọi trong vùng động (<Suspense>). */
export const layNguoiDung = cache(async (): Promise<NguoiDungPhien | null> => {
  const phien = await getAuth().api.getSession({ headers: await headers() });
  if (!phien) return null;
  const u = phien.user as typeof phien.user & { vaiTro?: VaiTro; hoTen?: string | null; sdt?: string | null };
  return { id: u.id, email: u.email, name: u.name, vaiTro: u.vaiTro ?? "khach", hoTen: u.hoTen ?? null, sdt: u.sdt ?? null };
});

/**
 * Trang/hành động chỉ dành cho admin. Layout đã kiểm tra, nhưng mỗi trang và mỗi server action
 * vẫn phải gọi lại (layout và trang render song song; action gọi được trực tiếp).
 */
/** Trang/hành động chỉ dành cho admin: chưa đăng nhập, hoặc không phải admin, thì về trang đăng nhập. */
export async function yeuCauAdmin(): Promise<NguoiDungPhien> {
  const nd = await layNguoiDung();
  if (!nd) redirect("/admin/dang-nhap");
  if (nd.vaiTro !== "admin") redirect("/admin/dang-nhap?loi=khong-co-quyen");
  return nd;
}

/** Trang của Tài khoản khách: chưa đăng nhập thì về trang đăng nhập (kèm đường quay lại). */
export async function yeuCauKhach(quayLai = "/tai-khoan"): Promise<NguoiDungPhien> {
  const nd = await layNguoiDung();
  if (!nd) redirect(`/tai-khoan/dang-nhap?tiep=${encodeURIComponent(quayLai)}`);
  return nd;
}
