"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { donHang } from "@/db/schema";
import { chuanHoaSdt } from "@/lib/sdt";

/** Tra cứu đơn: Mã đơn + SĐT khớp thì chuyển tới trang đơn (mục 5.5). [P2] giới hạn tần suất theo IP. */
export async function traCuuDon(_truoc: { loi: string | null }, form: FormData): Promise<{ loi: string | null }> {
  const maDon = String(form.get("maDon") ?? "").trim().toUpperCase();
  const sdt = chuanHoaSdt(String(form.get("sdt") ?? ""));
  if (!/^DS[A-Z0-9]{6}$/.test(maDon) || !sdt) return { loi: "Vui lòng nhập đúng Mã đơn (DS + 6 ký tự) và số điện thoại." };
  const [don] = await getDb()
    .select({ token: donHang.token })
    .from(donHang)
    .where(and(eq(donHang.maDon, maDon), eq(donHang.sdt, sdt)));
  // Cùng một thông báo cho mọi trường hợp không khớp, để không dò được Mã đơn.
  if (!don) return { loi: "Không tìm thấy đơn khớp Mã đơn và số điện thoại này." };
  redirect(`/don-hang/${don.token}`);
}
