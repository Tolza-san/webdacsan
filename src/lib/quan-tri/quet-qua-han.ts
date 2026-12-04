import "server-only";
import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { getDb } from "@/db";
import { quetDonQuaHan } from "@/lib/don-hang/thao-tac";
import { TAG } from "@/lib/doc-du-lieu";
import { getEnv } from "@/lib/env";
import { notify } from "@/lib/thong-bao/notify";

/**
 * "Quét trước khi dùng" (mục 5.4) cho các màn admin: huỷ đơn VietQR quá hạn rồi, sau khi trả trang,
 * làm mới danh mục hàng (tồn kho được cộng lại) và gửi email "đã huỷ" cho từng đơn.
 * Gọi được trong Server Component (sau `yeuCauAdmin()`) lẫn Server Action: `revalidateTag` không
 * được gọi lúc render, nên đặt trong `after()`.
 */
export async function quetDonQuaHanVaThongBao(): Promise<number[]> {
  const db = getDb();
  const daHuy = await quetDonQuaHan(db, new Date());
  if (daHuy.length > 0) {
    const env = getEnv();
    after(async () => {
      revalidateTag(TAG.danhMucHang, "max");
      for (const id of daHuy) await notify("huy_qua_han", id, { db, env });
    });
  }
  return daHuy;
}
