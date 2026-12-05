"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { after } from "next/server";
import { getDb } from "@/db";
import { donHang } from "@/db/schema";
import { thucHienThaoTac } from "@/lib/don-hang/thao-tac";
import { TAG } from "@/lib/doc-du-lieu";
import { getEnv } from "@/lib/env";
import { notify } from "@/lib/thong-bao/notify";

/** Khách tự huỷ đơn (mục 5.3 dòng 5). Quyền dựa trên token bí mật của trang đơn. */
export async function khachHuyDon(token: string): Promise<{ ok: true } | { ok: false; loi: string }> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return { ok: false, loi: "Không tìm thấy đơn." };
  const db = getDb();
  const [don] = await db.select({ id: donHang.id }).from(donHang).where(eq(donHang.token, token));
  if (!don) return { ok: false, loi: "Không tìm thấy đơn." };
  const kq = await thucHienThaoTac(db, don.id, { loai: "khach_huy" }, { nguoi: "khach" }, new Date());
  if (!kq.ok) return { ok: false, loi: "Đơn không còn huỷ được. Vui lòng liên hệ cửa hàng." };
  updateTag(TAG.danhMucHang); // tồn kho đã được cộng lại
  after(() => notify("khach_huy", don.id, { db, env: getEnv() }));
  return { ok: true };
}
