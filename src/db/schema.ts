import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * Schema DB. Bước 1 chỉ có Cấu hình cửa hàng ở mức tối thiểu; các bước sau
 * bổ sung theo mục 3 của đặc tả. Tiền là số nguyên VND, cân nặng là gram nguyên,
 * thời gian lưu UTC.
 */

/** Cấu hình cửa hàng: luôn đúng một bản ghi, id = 1 (mục 3.3). */
export const cauHinhCuaHang = sqliteTable("cau_hinh_cua_hang", {
  id: integer("id").primaryKey(),
  tenCuaHang: text("ten_cua_hang").notNull(),
  khauHieu: text("khau_hieu").notNull(),
  nhanDon: integer("nhan_don", { mode: "boolean" }).notNull().default(true),
  capNhatLuc: integer("cap_nhat_luc", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});
