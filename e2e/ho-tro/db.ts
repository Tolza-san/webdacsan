import { createClient } from "@libsql/client";

/** Truy cập trực tiếp e2e.db (cùng file với server) để đọc tồn kho, đổi Cấu hình cửa hàng. */
// Cố định, không đọc DATABASE_URL: ở CI biến đó trỏ vào ci.db (DB của bước build), khác DB của server e2e.
// Phải trùng với DATABASE_URL trong webServer.env của playwright.config.ts.
const URL_DB = "file:e2e.db";

async function voiDb<T>(f: (db: ReturnType<typeof createClient>) => Promise<T>): Promise<T> {
  const db = createClient({ url: URL_DB });
  try {
    // Server ghi cùng lúc (vd. email gửi sau phản hồi): chờ khoá thay vì lỗi SQLITE_BUSY.
    await db.execute("PRAGMA busy_timeout = 10000");
    // WAL (lưu trong file): test đọc DB không chặn lệnh ghi của server (notify chạy sau phản hồi), tránh mất email vì SQLITE_BUSY.
    await db.execute("PRAGMA journal_mode = WAL");
    return await f(db);
  } finally {
    db.close();
  }
}

export const SLUG_DAC_SAN = "me-xung-hue";
export const SLUG_QUY_CACH = "hop-250g";

export function tonKho(dacSan = SLUG_DAC_SAN, quyCach = SLUG_QUY_CACH): Promise<number> {
  return voiDb(async (db) => {
    const kq = await db.execute({
      sql: `SELECT q.ton_kho AS n FROM quy_cach q JOIN dac_san d ON d.id = q.dac_san_id WHERE d.slug = ? AND q.slug = ?`,
      args: [dacSan, quyCach],
    });
    return Number(kq.rows[0].n);
  });
}

export function docNhanDon(): Promise<boolean> {
  return voiDb(async (db) => Boolean(Number((await db.execute("SELECT nhan_don AS n FROM cau_hinh_cua_hang WHERE id = 1")).rows[0].n)));
}

export function datNhanDon(bat: boolean): Promise<void> {
  return voiDb(async (db) => {
    await db.execute({ sql: "UPDATE cau_hinh_cua_hang SET nhan_don = ? WHERE id = 1", args: [bat ? 1 : 0] });
  });
}

export function trangThaiDon(maDon: string): Promise<{ trangThaiDon: string; trangThaiThanhToan: string }> {
  return voiDb(async (db) => {
    const kq = await db.execute({ sql: "SELECT trang_thai_don AS a, trang_thai_thanh_toan AS b FROM don_hang WHERE ma_don = ?", args: [maDon] });
    return { trangThaiDon: String(kq.rows[0].a), trangThaiThanhToan: String(kq.rows[0].b) };
  });
}

export function demDon(): Promise<number> {
  return voiDb(async (db) => Number((await db.execute("SELECT COUNT(*) AS n FROM don_hang")).rows[0].n));
}

export function taiKhoanNhan(): Promise<{ soTaiKhoan: string; nganHang: string }> {
  return voiDb(async (db) => {
    const r = (await db.execute("SELECT so_tai_khoan AS s, ngan_hang_ten AS n FROM cau_hinh_cua_hang WHERE id = 1")).rows[0];
    return { soTaiKhoan: String(r.s), nganHang: String(r.n) };
  });
}

export function demGiaoDich(idGiaoDich: string): Promise<number> {
  return voiDb(async (db) =>
    Number((await db.execute({ sql: "SELECT COUNT(*) AS n FROM giao_dich_chuyen_khoan WHERE id_giao_dich = ?", args: [idGiaoDich] })).rows[0].n),
  );
}

export function tongTienDon(maDon: string): Promise<number> {
  return voiDb(async (db) => Number((await db.execute({ sql: "SELECT tong_tien AS n FROM don_hang WHERE ma_don = ?", args: [maDon] })).rows[0].n));
}

/** id giao dịch (dạng "sepay:<id>") đã ghi cho đơn. */
export function giaoDichCuaDon(maDon: string): Promise<string[]> {
  return voiDb(async (db) => {
    const r = await db.execute({
      sql: "SELECT id_giao_dich AS g FROM giao_dich_chuyen_khoan WHERE don_id = (SELECT id FROM don_hang WHERE ma_don = ?)",
      args: [maDon],
    });
    return r.rows.map((x) => String(x.g));
  });
}

export function docDon(maDon: string): Promise<{ tienHang: number; tienGiam: number; phiShip: number; tongTien: number; maGiamGia: { ma: string } | null }> {
  return voiDb(async (db) => {
    const r = (await db.execute({ sql: "SELECT tien_hang, tien_giam, phi_ship, tong_tien, ma_giam_gia FROM don_hang WHERE ma_don = ?", args: [maDon] })).rows[0];
    return {
      tienHang: Number(r.tien_hang),
      tienGiam: Number(r.tien_giam),
      phiShip: Number(r.phi_ship),
      tongTien: Number(r.tong_tien),
      maGiamGia: r.ma_giam_gia ? JSON.parse(String(r.ma_giam_gia)) : null,
    };
  });
}

export function daDungMa(ma: string): Promise<number> {
  return voiDb(async (db) => Number((await db.execute({ sql: "SELECT da_dung AS n FROM ma_giam_gia WHERE ma = ?", args: [ma] })).rows[0].n));
}

export function giaBan(dacSan = SLUG_DAC_SAN, quyCach = SLUG_QUY_CACH): Promise<number> {
  return voiDb(async (db) =>
    Number((await db.execute({ sql: "SELECT q.gia_ban AS n FROM quy_cach q JOIN dac_san d ON d.id = q.dac_san_id WHERE d.slug = ? AND q.slug = ?", args: [dacSan, quyCach] })).rows[0].n),
  );
}

export function datGiaBan(gia: number, dacSan = SLUG_DAC_SAN, quyCach = SLUG_QUY_CACH): Promise<void> {
  return voiDb(async (db) => {
    await db.execute({
      sql: "UPDATE quy_cach SET gia_ban = ? WHERE slug = ? AND dac_san_id = (SELECT id FROM dac_san WHERE slug = ?)",
      args: [gia, quyCach, dacSan],
    });
  });
}

/** Thư mới nhất trong hộp thư dev (log_thong_bao) gửi tới một email, theo sự kiện. */
export function thuMoiNhat(nguoiNhan: string, suKien: string): Promise<{ tieuDe: string; noiDungText: string } | null> {
  return voiDb(async (db) => {
    const r = (
      await db.execute({
        sql: "SELECT tieu_de AS t, noi_dung_text AS n FROM log_thong_bao WHERE nguoi_nhan = ? AND su_kien = ? ORDER BY id DESC LIMIT 1",
        args: [nguoiNhan, suKien],
      })
    ).rows[0];
    return r ? { tieuDe: String(r.t), noiDungText: String(r.n ?? "") } : null;
  });
}

/** Số Bản ghi đồng ý gắn với tài khoản có email này. */
export function demDongYTaiKhoan(email: string): Promise<number> {
  return voiDb(async (db) =>
    Number(
      (await db.execute({ sql: `SELECT COUNT(*) AS n FROM ban_ghi_dong_y b JOIN "user" u ON u.id = b.user_id WHERE u.email = ?`, args: [email] })).rows[0].n,
    ),
  );
}

/** Thêm một slug cũ trỏ tới một Đặc sản (giả lập admin đã đổi slug). */
export function themSlugCuDacSan(slugCu: string, slugDacSan: string): Promise<void> {
  return voiDb(async (db) => {
    const r = await db.execute({ sql: "SELECT id FROM dac_san WHERE slug = ?", args: [slugDacSan] });
    const id = Number(r.rows[0]?.id);
    await db.execute({
      sql: "INSERT OR IGNORE INTO slug_cu (loai, slug_cu, doi_tuong_id) VALUES ('dac_san', ?, ?)",
      args: [slugCu, id],
    });
  });
}

/** Các Bản ghi đồng ý loại `khuyen_mai` của tài khoản (cũ → mới): true là bật, false là tắt. */
export function banGhiKhuyenMai(email: string): Promise<boolean[]> {
  return voiDb(async (db) => {
    const r = await db.execute({
      sql: `SELECT b.dong_y AS d FROM ban_ghi_dong_y b JOIN "user" u ON u.id = b.user_id WHERE u.email = ? AND b.loai = 'khuyen_mai' ORDER BY b.id`,
      args: [email],
    });
    return r.rows.map((x) => Boolean(Number(x.d)));
  });
}

/** Ghi chú + cờ Cần kiểm tra của đơn. */
export function canKiemTraDon(maDon: string): Promise<boolean> {
  return voiDb(async (db) => Boolean(Number((await db.execute({ sql: "SELECT can_kiem_tra AS n FROM don_hang WHERE ma_don = ?", args: [maDon] })).rows[0].n)));
}

/** Các dòng Nhật ký tồn kho gắn với một đơn: [slugDacSan/slugQuyCach, soCu, soMoi, lyDo]. */
export function nhatKyTonKhoCuaDon(maDon: string): Promise<{ quyCach: string; soCu: number; soMoi: number; lyDo: string }[]> {
  return voiDb(async (db) => {
    const r = await db.execute({
      sql: `SELECT d.slug AS ds, q.slug AS qc, n.so_cu AS cu, n.so_moi AS moi, n.ly_do AS ly
            FROM nhat_ky_ton_kho n JOIN quy_cach q ON q.id = n.quy_cach_id JOIN dac_san d ON d.id = q.dac_san_id
            WHERE n.don_id = (SELECT id FROM don_hang WHERE ma_don = ?) ORDER BY n.id`,
      args: [maDon],
    });
    return r.rows.map((x) => ({ quyCach: `${x.ds}/${x.qc}`, soCu: Number(x.cu), soMoi: Number(x.moi), lyDo: String(x.ly) }));
  });
}

/** Giá trị một cột của Cấu hình cửa hàng (để khôi phục sau khi test sửa qua trang admin). */
export function docCotCauHinh(cot: "phap_ly_mst" | "nhan_don"): Promise<string> {
  return voiDb(async (db) => String((await db.execute(`SELECT ${cot} AS v FROM cau_hinh_cua_hang WHERE id = 1`)).rows[0].v ?? ""));
}

export function idDon(maDon: string): Promise<number> {
  return voiDb(async (db) => Number((await db.execute({ sql: "SELECT id AS n FROM don_hang WHERE ma_don = ?", args: [maDon] })).rows[0].n));
}

/** Nhật ký tồn kho của một Quy cách (cũ → mới), theo slug Đặc sản + slug Quy cách. */
export function nhatKyTonKhoCuaQuyCach(dacSan: string, quyCach: string): Promise<{ soCu: number; soMoi: number; lyDo: string; ghiChu: string | null }[]> {
  return voiDb(async (db) => {
    const r = await db.execute({
      sql: `SELECT n.so_cu AS cu, n.so_moi AS moi, n.ly_do AS ly, n.ghi_chu AS gc
            FROM nhat_ky_ton_kho n JOIN quy_cach q ON q.id = n.quy_cach_id JOIN dac_san d ON d.id = q.dac_san_id
            WHERE d.slug = ? AND q.slug = ? ORDER BY n.id`,
      args: [dacSan, quyCach],
    });
    return r.rows.map((x) => ({ soCu: Number(x.cu), soMoi: Number(x.moi), lyDo: String(x.ly), ghiChu: x.gc === null ? null : String(x.gc) }));
  });
}

/** Chạy một câu SELECT tuỳ ý trên e2e.db (chỉ dùng để đọc kiểm tra). */
export function docDb(sql: string, args: (string | number)[] = []): Promise<Record<string, unknown>[]> {
  return voiDb(async (db) => (await db.execute({ sql, args })).rows.map((r) => ({ ...r })));
}

/** Chạy một lệnh ghi bất kỳ trên e2e.db (vd. tạo trigger giả lập lỗi). */
export function ghiDb(sql: string, args: (string | number)[] = []): Promise<void> {
  return voiDb(async (db) => {
    await db.execute({ sql, args });
  });
}

/** Số thư trong log_thong_bao theo sự kiện bắt đầu bằng tiền tố (vd. "tong_ket_ngay:"). */
export function demThuTheoSuKien(tienTo: string): Promise<number> {
  return voiDb(async (db) => Number((await db.execute({ sql: "SELECT COUNT(*) AS n FROM log_thong_bao WHERE su_kien LIKE ?", args: [`${tienTo}%`] })).rows[0].n));
}

/** Đặt thẳng tồn kho của một Quy cách (để dựng tình huống, rồi khôi phục trong finally). */
export function datTonKho(so: number, dacSan = SLUG_DAC_SAN, quyCach = SLUG_QUY_CACH): Promise<void> {
  return voiDb(async (db) => {
    await db.execute({
      sql: "UPDATE quy_cach SET ton_kho = ? WHERE slug = ? AND dac_san_id = (SELECT id FROM dac_san WHERE slug = ?)",
      args: [so, quyCach, dacSan],
    });
  });
}

/** Xoá các thư trong log_thong_bao có sự kiện bắt đầu bằng tiền tố (để dựng lại tình huống "chưa gửi"). */
export function xoaThuTheoSuKien(tienTo: string): Promise<void> {
  return voiDb(async (db) => {
    await db.execute({ sql: "DELETE FROM log_thong_bao WHERE su_kien LIKE ?", args: [`${tienTo}%`] });
  });
}
