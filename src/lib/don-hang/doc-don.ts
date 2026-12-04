import "server-only";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { dongDon, donHang, nhatKyDon } from "@/db/schema";

/** Đơn theo token bí mật (trang đơn của khách). Không cache: dữ liệu riêng, đổi theo trạng thái. */
export async function layDonTheoToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const db = getDb();
  const [don] = await db.select().from(donHang).where(eq(donHang.token, token));
  if (!don) return null;
  const dong = await db.select().from(dongDon).where(eq(dongDon.donId, don.id));
  return { ...don, dong };
}

/** Đơn đầy đủ cho trang chi tiết admin: dòng đơn + nhật ký. */
export async function layDonAdmin(maDon: string) {
  if (!/^DS[A-Z0-9]{6}$/.test(maDon)) return null;
  const db = getDb();
  const [don] = await db.select().from(donHang).where(eq(donHang.maDon, maDon));
  if (!don) return null;
  const [dong, nhatKy] = await Promise.all([
    db.select().from(dongDon).where(eq(dongDon.donId, don.id)),
    db.select().from(nhatKyDon).where(eq(nhatKyDon.donId, don.id)).orderBy(asc(nhatKyDon.id)),
  ]);
  return { ...don, dong, nhatKy };
}
export type DonAdmin = NonNullable<Awaited<ReturnType<typeof layDonAdmin>>>;
