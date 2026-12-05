import { and, count, desc, eq, gte, like, lt, or, sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db";
import { donHang } from "@/db/schema";
import { chuanHoaSdt } from "@/lib/sdt";

/** Danh sách đơn cho admin (mục 12): tab, tìm kiếm, khoảng ngày. */

export const TAB_DON = [
  { ma: "cho_xac_nhan", ten: "Chờ xác nhận" },
  { ma: "dang_chuan_bi", ten: "Đang chuẩn bị" },
  { ma: "dang_giao", ten: "Đang giao" },
  { ma: "can_kiem_tra", ten: "Cần kiểm tra" },
  { ma: "cho_hoan_tien", ten: "Chờ hoàn tiền" },
  { ma: "tat_ca", ten: "Tất cả" },
] as const;
export type TabDon = (typeof TAB_DON)[number]["ma"];

export const DIEU_KIEN_TAB: Record<TabDon, SQL | undefined> = {
  // VietQR chờ thanh toán không cần admin xác nhận (bước 6 có danh sách riêng).
  cho_xac_nhan: and(eq(donHang.trangThaiDon, "cho_xac_nhan"), eq(donHang.phuongThuc, "cod")),
  dang_chuan_bi: eq(donHang.trangThaiDon, "dang_chuan_bi"),
  dang_giao: eq(donHang.trangThaiDon, "dang_giao"),
  can_kiem_tra: eq(donHang.canKiemTra, true),
  cho_hoan_tien: and(eq(donHang.trangThaiDon, "da_huy"), eq(donHang.trangThaiThanhToan, "da_thanh_toan")),
  tat_ca: undefined,
};

/** Đầu ngày (00:00 giờ Việt Nam, UTC+7) của chuỗi YYYY-MM-DD, dạng UTC. */
const dauNgayVN = (ngay: string) => new Date(`${ngay}T00:00:00+07:00`);
const laNgay = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(dauNgayVN(s).getTime());
/** Thoát ký tự đặc biệt của LIKE. */
const thoatLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export type BoLocDon = { tab: TabDon; q?: string; tu?: string; den?: string; trang?: number };
export const SO_DON_MOI_TRANG = 50;

export async function locDon(db: Db, boLoc: BoLocDon) {
  const dieuKienChung: (SQL | undefined)[] = [];
  const q = boLoc.q?.trim().slice(0, 100);
  if (q) {
    const mau = `%${thoatLike(q)}%`;
    const sdt = chuanHoaSdt(q);
    dieuKienChung.push(
      or(
        sql`${donHang.maDon} LIKE ${`%${thoatLike(q.toUpperCase())}%`} ESCAPE '\\'`,
        sql`${donHang.hoTen} LIKE ${mau} ESCAPE '\\'`,
        sql`${donHang.email} LIKE ${mau.toLowerCase()} ESCAPE '\\'`,
        sdt ? eq(donHang.sdt, sdt) : like(donHang.sdt, `%${q.replace(/\D/g, "") || "x"}%`),
      ),
    );
  }
  if (laNgay(boLoc.tu)) dieuKienChung.push(gte(donHang.taoLuc, dauNgayVN(boLoc.tu!)));
  if (laNgay(boLoc.den)) dieuKienChung.push(lt(donHang.taoLuc, new Date(dauNgayVN(boLoc.den!).getTime() + 86_400_000)));

  const where = and(...dieuKienChung, DIEU_KIEN_TAB[boLoc.tab]);
  const trang = Math.max(1, Math.floor(boLoc.trang ?? 1));

  const [ds, [{ tong }], soTheoTab] = await Promise.all([
    db
      .select({
        id: donHang.id,
        maDon: donHang.maDon,
        taoLuc: donHang.taoLuc,
        hoTen: donHang.hoTen,
        sdt: donHang.sdt,
        tinhTen: donHang.tinhTen,
        tongTien: donHang.tongTien,
        phuongThuc: donHang.phuongThuc,
        trangThaiDon: donHang.trangThaiDon,
        trangThaiThanhToan: donHang.trangThaiThanhToan,
        canKiemTra: donHang.canKiemTra,
      })
      .from(donHang)
      .where(where)
      .orderBy(desc(donHang.taoLuc), desc(donHang.id))
      .limit(SO_DON_MOI_TRANG)
      .offset((trang - 1) * SO_DON_MOI_TRANG),
    db.select({ tong: count() }).from(donHang).where(where),
    Promise.all(
      TAB_DON.map(async (t) => {
        const [{ n }] = await db.select({ n: count() }).from(donHang).where(and(...dieuKienChung, DIEU_KIEN_TAB[t.ma]));
        return [t.ma, n] as const;
      }),
    ).then((x) => Object.fromEntries(x) as Record<TabDon, number>),
  ]);
  return { don: ds, tong, soTheoTab, trang };
}
