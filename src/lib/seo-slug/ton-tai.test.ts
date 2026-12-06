import { beforeAll, describe, expect, it } from "vitest";
import { createDb } from "@/db";
import { chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { DU_LIEU_TEST } from "@/lib/danh-muc-hang/fixture.test-data";
import { dungTapDuongDan, khongCoTrang, type TapDuongDan } from "./ton-tai";

let tap: TapDuongDan;

beforeAll(async () => {
  const db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await chenDanhMucHang(db, DU_LIEU_TEST);
  const dm = await taiDanhMucHang(db);
  tap = dungTapDuongDan(dm);
});

describe("khongCoTrang", () => {
  it("slug có trang thì không chặn, kể cả Đặc sản Ẩn (vẫn mở được, chỉ noindex)", () => {
    expect(khongCoTrang(tap, "/dac-san/pia")).toBe(false);
    expect(khongCoTrang(tap, "/dac-san/nuoc-mam")).toBe(false);
    expect(khongCoTrang(tap, "/hop-qua/tet-ba-mien")).toBe(false);
    expect(khongCoTrang(tap, "/danh-muc/banh-keo/")).toBe(false);
    expect(khongCoTrang(tap, "/dia-danh/hue")).toBe(false);
  });

  it("slug lạ là không có trang", () => {
    for (const goc of ["/dac-san/", "/hop-qua/", "/danh-muc/", "/dia-danh/"]) expect(khongCoTrang(tap, goc + "khong-co")).toBe(true);
    expect(khongCoTrang(tap, "/dac-san/%E0%A4%A")).toBe(true); // mã hoá hỏng
  });

  it("Danh mục / Địa danh chỉ có món Ẩn thì không có trang (giống trang tự gọi notFound)", () => {
    expect(khongCoTrang(tap, "/danh-muc/mam")).toBe(true);
    expect(khongCoTrang(tap, "/dia-danh/phu-quoc")).toBe(true);
  });

  it("đường dẫn không phải trang slug thì không đụng tới", () => {
    expect(khongCoTrang(tap, "/dac-san")).toBe(false);
    expect(khongCoTrang(tap, "/gio-hang")).toBe(false);
    expect(khongCoTrang(tap, "/dac-san/a/b")).toBe(false);
  });
});
