import { beforeAll, describe, expect, it } from "vitest";
import { createDb } from "@/db";
import { chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { DU_LIEU_TEST } from "@/lib/danh-muc-hang/fixture.test-data";
import { taiDanhMucHang, type DanhMucHang } from "@/lib/danh-muc-hang/tai";
import { dungSitemap } from "./sitemap";

let dm: DanhMucHang;
beforeAll(async () => {
  const db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await chenDanhMucHang(db, DU_LIEU_TEST);
  dm = await taiDanhMucHang(db);
});

describe("dungSitemap", () => {
  it("chỉ gồm món đang bán, Danh mục/Địa danh đang hiện; bỏ món Ẩn, hộp Ẩn, Địa danh chỉ có món Ẩn", () => {
    const urls = dungSitemap(dm, "https://x.vn").map((u) => u.url);
    expect(urls).toContain("https://x.vn/");
    expect(urls).toContain("https://x.vn/dac-san/me-xung");
    expect(urls).toContain("https://x.vn/hop-qua/tet-ba-mien");
    expect(urls).toContain("https://x.vn/danh-muc/banh-keo");
    expect(urls).toContain("https://x.vn/chinh-sach/bao-mat");
    expect(urls).not.toContain("https://x.vn/dac-san/nuoc-mam");
    expect(urls).not.toContain("https://x.vn/hop-qua/hop-an");
    expect(urls).not.toContain("https://x.vn/dia-danh/phu-quoc");
    expect(urls).not.toContain("https://x.vn/danh-muc/mam");
  });
});
