import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { phienBanChinhSach } from "@/db/schema";
import { chenChinhSachV1 } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import {
  danhSachChinhSach,
  lichSuPhienBan,
  linkPhienBan,
  phienBanHienHanh,
  trangTuDoanUrl,
  xuatBanPhienBan,
} from "./chinh-sach";

let db: Db;
const ngayV1 = new Date("2026-12-01T00:00:00Z");
const bayGio = new Date("2026-12-05T03:00:00Z");

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  const md = "# V1";
  await chenChinhSachV1(db, { gioi_thieu: md, dieu_khoan: md, bao_mat: md, van_chuyen: md, thanh_toan: md, doi_tra: md, khieu_nai: md }, ngayV1);
});

describe("xuatBanPhienBan", () => {
  it("tạo phiên bản số lớn nhất + 1, hiệu lực ngay, nội dung đã cắt khoảng trắng", async () => {
    expect(await xuatBanPhienBan(db, "doi_tra", "  # Đổi trả mới\n\nNội dung.  ", bayGio)).toEqual({ ok: true, soPhienBan: 2 });
    expect(await xuatBanPhienBan(db, "doi_tra", "# Bản 3", bayGio)).toEqual({ ok: true, soPhienBan: 3 });
    const ban = await phienBanHienHanh(db, "doi_tra");
    expect(ban).toMatchObject({ soPhienBan: 3, noiDung: "# Bản 3", ngayHieuLuc: bayGio });
    // Trang khác không bị ảnh hưởng
    expect((await phienBanHienHanh(db, "bao_mat"))?.soPhienBan).toBe(1);
  });

  it("phiên bản cũ giữ nguyên nội dung", async () => {
    await xuatBanPhienBan(db, "bao_mat", "# V2", bayGio);
    const tatCa = await db.select().from(phienBanChinhSach);
    expect(tatCa.find((b) => b.trang === "bao_mat" && b.soPhienBan === 1)?.noiDung).toBe("# V1");
  });

  it("từ chối trang lạ, nội dung trống, quá dài, không phải chuỗi", async () => {
    expect(await xuatBanPhienBan(db, "tra_cuu_don", "# X", bayGio)).toMatchObject({ ok: false });
    expect(await xuatBanPhienBan(db, "doi_tra", "   \n ", bayGio)).toMatchObject({ ok: false });
    expect(await xuatBanPhienBan(db, "doi_tra", "a".repeat(100_001), bayGio)).toMatchObject({ ok: false });
    expect(await xuatBanPhienBan(db, "doi_tra", 123, bayGio)).toMatchObject({ ok: false });
    expect(await db.select().from(phienBanChinhSach)).toHaveLength(7);
  });

  it("nhận đúng 100.000 ký tự", async () => {
    expect(await xuatBanPhienBan(db, "doi_tra", "a".repeat(100_000), bayGio)).toEqual({ ok: true, soPhienBan: 2 });
  });

  it("từ chối nội dung giống phiên bản hiện hành (kể cả khác khoảng trắng đầu/cuối)", async () => {
    expect(await xuatBanPhienBan(db, "doi_tra", "\n# V1\n", bayGio)).toEqual({ ok: false, loi: "Nội dung giống phiên bản hiện hành." });
  });

  it("trang chưa có phiên bản nào thì tạo phiên bản 1", async () => {
    const db2 = createDb({ DATABASE_URL: ":memory:" });
    await applyMigrations(db2);
    expect(await xuatBanPhienBan(db2, "gioi_thieu", "# Giới thiệu", bayGio)).toEqual({ ok: true, soPhienBan: 1 });
  });

  it("trùng số phiên bản (hai admin xuất bản cùng lúc) thì báo tải lại", async () => {
    // Giả lập: bản v2 do người khác chèn ngay sau khi hàm đọc số lớn nhất.
    const goc = db.insert.bind(db);
    let daChen = false;
    db.insert = ((bang: typeof phienBanChinhSach) => {
      if (!daChen) {
        daChen = true;
        return {
          values: async (v: typeof phienBanChinhSach.$inferInsert) => {
            await goc(bang).values({ ...v, noiDung: "# Của người khác" });
            return goc(bang).values(v);
          },
        };
      }
      return goc(bang);
    }) as never;
    const kq = await xuatBanPhienBan(db, "doi_tra", "# Của tôi", bayGio);
    expect(kq.ok).toBe(false);
    if (!kq.ok) expect(kq.loi).toContain("Tải lại trang");
    expect((await phienBanHienHanh(db, "doi_tra"))?.noiDung).toBe("# Của người khác");
  });
});

describe("danhSachChinhSach và lichSuPhienBan", () => {
  it("liệt kê đủ 7 trang với phiên bản hiện hành và số phiên bản", async () => {
    await xuatBanPhienBan(db, "van_chuyen", "# V2", bayGio);
    const ds = await danhSachChinhSach(db);
    expect(ds).toHaveLength(7);
    expect(ds.find((t) => t.trang === "van_chuyen")).toMatchObject({ soPhienBan: 2, soLuong: 2, ngayHieuLuc: bayGio });
    expect(ds.find((t) => t.trang === "khieu_nai")).toMatchObject({ soPhienBan: 1, soLuong: 1, ngayHieuLuc: ngayV1 });
  });

  it("lịch sử xếp mới nhất trước", async () => {
    await xuatBanPhienBan(db, "thanh_toan", "# V2", bayGio);
    expect((await lichSuPhienBan(db, "thanh_toan")).map((b) => b.soPhienBan)).toEqual([2, 1]);
  });
});

describe("đường dẫn", () => {
  it("đổi qua lại đoạn URL admin và chặn trang lạ", () => {
    expect(trangTuDoanUrl("dieu-khoan")).toBe("dieu_khoan");
    expect(trangTuDoanUrl("gioi-thieu")).toBe("gioi_thieu");
    expect(trangTuDoanUrl("khong-co")).toBeNull();
  });

  it("link phiên bản công khai; Giới thiệu chưa có trang theo phiên bản", () => {
    expect(linkPhienBan("doi_tra", 2)).toBe("/chinh-sach/doi-tra/phien-ban/2");
    expect(linkPhienBan("gioi_thieu", 2)).toBeNull();
  });
});
