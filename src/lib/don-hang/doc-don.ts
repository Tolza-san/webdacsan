import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { dongDon, donHang } from "@/db/schema";

/** Đơn theo token bí mật (trang đơn của khách). Không cache: dữ liệu riêng, đổi theo trạng thái. */
export async function layDonTheoToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const db = getDb();
  const [don] = await db.select().from(donHang).where(eq(donHang.token, token));
  if (!don) return null;
  const dong = await db.select().from(dongDon).where(eq(dongDon.donId, don.id));
  return { ...don, dong };
}
