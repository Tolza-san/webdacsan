import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { describe, expect, it } from "vitest";
import * as schema from "./schema";
import { xuatSql } from "./sao-luu";
import { applyMigrations, seed } from "./tasks";

describe("xuatSql (sao lưu)", () => {
  it("xuất rồi nạp vào DB trống ra đúng số dòng mỗi bảng; giữ chuỗi có dấu nháy, NULL, JSON", async () => {
    const goc = createClient({ url: ":memory:" });
    const db = drizzle(goc, { schema });
    await applyMigrations(db);
    await seed(db);
    await goc.execute("UPDATE cau_hinh_cua_hang SET khau_hieu = 'Quà quê '' ba miền', phap_ly_link_thong_bao = NULL");

    const { sql, soDong } = await xuatSql(goc);
    expect(soDong.dac_san).toBeGreaterThan(0);
    expect(sql).toContain("CREATE INDEX");

    const moi = createClient({ url: ":memory:" });
    await moi.executeMultiple(sql);
    for (const [bang, n] of Object.entries(soDong)) {
      const r = await moi.execute(`SELECT COUNT(*) AS n FROM "${bang}"`);
      expect(Number(r.rows[0].n), bang).toBe(n);
    }
    const [ch] = (await moi.execute("SELECT khau_hieu, phap_ly_link_thong_bao, bang_phi_ship FROM cau_hinh_cua_hang")).rows;
    expect(ch.khau_hieu).toBe("Quà quê ' ba miền");
    expect(ch.phap_ly_link_thong_bao).toBeNull();
    expect(JSON.parse(String(ch.bang_phi_ship))).toHaveProperty("noi_tinh");
    // Bộ đếm AUTOINCREMENT được giữ: chèn thêm không trùng id cũ.
    const maxId = Number((await moi.execute("SELECT MAX(id) AS m FROM dac_san")).rows[0].m);
    const seq = Number((await moi.execute("SELECT seq FROM sqlite_sequence WHERE name = 'dac_san'")).rows[0]?.seq ?? maxId);
    expect(seq).toBeGreaterThanOrEqual(maxId);
  });
});
