"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { traCuu } from "@/lib/don-hang/tra-cuu";
import { getEnv } from "@/lib/env";
import { gioiHanBat } from "@/lib/gioi-han/tan-suat";
import { ipTinCay } from "@/lib/tai-khoan/duong-dan";

/** Tra cứu đơn: Mã đơn + SĐT khớp thì chuyển tới trang đơn (mục 5.5); có giới hạn tần suất (mục 17.5). */
export async function traCuuDon(_truoc: { loi: string | null }, form: FormData): Promise<{ loi: string | null }> {
  const kq = await traCuu(
    getDb(),
    { maDon: String(form.get("maDon") ?? ""), sdt: String(form.get("sdt") ?? "") },
    { bayGio: new Date(), ip: ipTinCay(await headers()), gioiHan: gioiHanBat(getEnv()) },
  );
  if (!kq.ok) return { loi: kq.loi };
  redirect(`/don-hang/${kq.token}`);
}
