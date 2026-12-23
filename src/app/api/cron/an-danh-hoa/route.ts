import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { quetAnDanh } from "@/lib/du-lieu/an-danh";
import { getEnv } from "@/lib/env";
import { xoaHoiThoaiCu } from "@/lib/hoi-thoai/hoi-thoai";
import { soSanhAnToan } from "@/lib/thanh-toan/sepay";

/**
 * Tác vụ hằng ngày (Vercel Cron, mục 10.5): ẩn danh đơn đang chờ vừa kết thúc và đơn kết thúc
 * đã quá 2 năm; xoá Hội thoại có tin cuối quá 12 tháng. Yêu cầu CRON_SECRET.
 */
export async function GET(req: NextRequest) {
  const env = getEnv();
  if (!env.CRON_SECRET || !soSanhAnToan(req.headers.get("authorization") ?? "", `Bearer ${env.CRON_SECRET}`)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const db = getDb();
  const bayGio = new Date();
  const kq = { ...(await quetAnDanh(db, bayGio)), hoiThoaiDaXoa: await xoaHoiThoaiCu(db, bayGio) };
  console.info(JSON.stringify({ su_kien: "cron_an_danh_hoa", ...kq }));
  return NextResponse.json({ ok: true, ...kq });
}
