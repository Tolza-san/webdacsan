import { revalidateTag } from "next/cache";
import { after, NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { quetDonQuaHan } from "@/lib/don-hang/thao-tac";
import { TAG } from "@/lib/doc-du-lieu";
import { getEnv } from "@/lib/env";
import { donLuotCu } from "@/lib/gioi-han/tan-suat";
import { soSanhAnToan } from "@/lib/thanh-toan/sepay";
import { notify } from "@/lib/thong-bao/notify";
import { guiTongKetNgay } from "@/lib/thong-bao/tong-ket-ngay";

/**
 * Lưới an toàn hằng ngày (Vercel Cron, mục 5.4): huỷ đơn VietQR quá hạn; dọn lượt giới hạn tần suất cũ;
 * gửi email tổng kết ngày hôm qua cho admin ([P2] mục 9.1). Gộp vào cron này vì gói Hobby giới hạn số cron.
 * Yêu cầu CRON_SECRET.
 */
export async function GET(req: NextRequest) {
  const env = getEnv();
  if (!env.CRON_SECRET || !soSanhAnToan(req.headers.get("authorization") ?? "", `Bearer ${env.CRON_SECRET}`)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const db = getDb();
  const daHuy = await quetDonQuaHan(db, new Date());
  await donLuotCu(db, new Date());
  if (daHuy.length > 0) revalidateTag(TAG.danhMucHang, "max");
  after(async () => {
    for (const id of daHuy) await notify("huy_qua_han", id, { db, env });
    // Chạy sau khi huỷ đơn quá hạn để số "việc cần xử lý" đã cập nhật; tự chặn trùng theo ngày.
    await guiTongKetNgay(db, env, new Date());
  });
  return NextResponse.json({ ok: true, daHuy: daHuy.length });
}
