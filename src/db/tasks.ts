import path from "node:path";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/libsql/migrator";
import type { Db } from "./index";
import { cauHinhCuaHang, maGiamGia, user } from "./schema";
import { chenChinhSachV1, chenDanhMucHang } from "./seed/chen";
import { chenDonMau } from "./seed/don-mau";
import { CHINH_SACH_V1 } from "./seed/chinh-sach";
import { DU_LIEU_MAU } from "./seed/du-lieu-mau";

/** Các tác vụ DB dùng chung cho script `db:*` và test (mục 15.2 của đặc tả). */

const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");

export async function applyMigrations(db: Db): Promise<void> {
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
}

/** Xoá mọi bảng, kể cả bảng theo dõi migration, để `db:reset` chạy lại từ đầu. */
export async function dropAllTables(db: Db): Promise<void> {
  const tables = await db.all<{ name: string }>(
    sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`,
  );
  await db.run(sql`PRAGMA foreign_keys = OFF`);
  for (const { name } of tables) {
    await db.run(sql.raw(`DROP TABLE IF EXISTS "${name.replaceAll('"', '""')}"`));
  }
  await db.run(sql`PRAGMA foreign_keys = ON`);
}

/**
 * Cấu hình cửa hàng ban đầu cho DB không seed (production): **Nhận đơn tắt**, pháp lý và tài khoản
 * nhận tiền để trống (mục 10.1). Có rồi thì không đổi gì. `pnpm admin:tao` gọi hàm này.
 */
export async function taoCauHinhBanDau(db: Db): Promise<boolean> {
  const moi = await db
    .insert(cauHinhCuaHang)
    .values({ id: 1, tenCuaHang: "Đặc Sản Quê Nhà", khauHieu: "Quà quê ba miền, gói trọn trong từng hộp quà", nhanDon: false })
    .onConflictDoNothing({ target: cauHinhCuaHang.id })
    .returning({ id: cauHinhCuaHang.id });
  return moi.length > 0;
}

/**
 * Dữ liệu mẫu. Chạy nhiều lần vẫn an toàn (không tạo trùng): Cấu hình cửa hàng,
 * danh mục hàng (bỏ qua nếu đã có Danh mục), Phiên bản chính sách v1 cho trang chưa có.
 * Bước 5 trở đi thêm tài khoản admin; bước 7 thêm 4 Mã giảm giá mẫu (bỏ qua mã đã có);
 * bước 10 thêm khách mẫu khach@local.test với đơn ở mọi trạng thái (bỏ qua nếu đã có đơn).
 */
export async function seed(db: Db): Promise<void> {
  await db
    .insert(cauHinhCuaHang)
    .values({
      id: 1,
      tenCuaHang: "Đặc Sản Quê Nhà",
      khauHieu: "Quà quê ba miền, gói trọn trong từng hộp quà",
      nhanDon: true,
      batChat: true,
      // Link giả để thử nút Zalo/Facebook; [P2] thay bằng tài khoản thật trong Cài đặt.
      lienHeZalo: "https://zalo.me/0900000000",
      lienHeFacebook: "https://m.me/dacsanquenha.mau",
      // Thông tin pháp lý mẫu, để footer có nội dung khi test. [P2] Thay bằng thông tin thật.
      phapLyTenChuThe: "Hộ kinh doanh Đặc Sản Quê Nhà (dữ liệu mẫu)",
      phapLyDiaChi: "123 Đường Mẫu, Phường Bến Thành, TP. Hồ Chí Minh",
      phapLyNguoiDaiDien: "Nguyễn Văn Mẫu",
      phapLySoDkkd: "41X8-000000",
      phapLyNgayCapDkkd: "01/01/2026",
      phapLyNoiCapDkkd: "Phòng Kinh tế Phường Bến Thành",
      phapLyMst: "0000000000",
      phapLySdt: "0900 000 000",
      phapLyEmail: "lienhe@example.com",
      // Tài khoản ngân hàng giả (mục 15.2) để thử VietQR; [P2] thay bằng tài khoản thật.
      nganHangBin: "970436",
      nganHangTen: "Vietcombank",
      soTaiKhoan: "1234567890",
      tenChuTaiKhoan: "NGUYEN VAN MAU",
    })
    .onConflictDoNothing({ target: cauHinhCuaHang.id });

  // Tài khoản admin mẫu: đăng nhập bằng OTP, ở local mã là 000000 (mục 15.2).
  const bayGio = new Date();
  await db
    .insert(user)
    .values({ id: "admin-mau", name: "Admin", email: "admin@local.test", emailVerified: true, vaiTro: "admin", createdAt: bayGio, updatedAt: bayGio })
    .onConflictDoNothing();

  // Mã giảm giá mẫu (mục 15.2). HETHAN đã hết hạn để thử thông báo lỗi.
  await db
    .insert(maGiamGia)
    .values([
      { ma: "TET10", loai: "phan_tram", giaTri: 10, mucTran: 50_000 },
      { ma: "GIAM30K", loai: "so_tien", giaTri: 30_000, donToiThieu: 300_000 },
      { ma: "FREESHIP", loai: "mien_ship", giaTri: 0 },
      { ma: "HETHAN", loai: "phan_tram", giaTri: 15, ketThuc: new Date("2026-01-01T00:00:00+07:00") },
    ])
    .onConflictDoNothing({ target: maGiamGia.ma });

  await chenDanhMucHang(db, DU_LIEU_MAU);
  await chenChinhSachV1(db, CHINH_SACH_V1, new Date("2026-12-01T00:00:00Z"));
  // Khách mẫu khach@local.test với đơn ở mọi trạng thái (cần danh mục hàng và chính sách ở trên).
  await chenDonMau(db);
}
