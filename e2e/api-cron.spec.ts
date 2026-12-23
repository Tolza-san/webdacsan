import { expect, test } from "@playwright/test";
import { demThuTheoSuKien, docDb, ghiDb, xoaThuTheoSuKien } from "./ho-tro/db";
import { CRON_SECRET } from "./ho-tro/sepay";

// Hai endpoint cron (mục 5.4, 10.5): cần CRON_SECRET dạng Bearer; trả JSON đúng dạng; email tổng kết ngày chỉ gửi một lần.
const co = { authorization: `Bearer ${CRON_SECRET}` };

test("an-danh-hoa: không khoá / sai khoá 401, đúng khoá 200 với số liệu; xoá Hội thoại quá 12 tháng", async ({ request }) => {
  // Một Hội thoại có tin cuối 13 tháng trước (dữ liệu e2e khác đều mới).
  const maBam = `e2e-cu-${Date.now()}`;
  const cu = Math.floor(Date.now() / 1000) - 395 * 86_400;
  await ghiDb("INSERT INTO hoi_thoai (ma_bam, tin_cuoi_luc, tao_luc) VALUES (?, ?, ?)", [maBam, cu, cu]);

  const khong = await request.get("/api/cron/an-danh-hoa");
  expect(khong.status()).toBe(401);
  expect(await khong.json()).toEqual({ ok: false });
  for (const authorization of ["Bearer sai", CRON_SECRET, `bearer ${CRON_SECRET}`, "Bearer "]) {
    expect((await request.get("/api/cron/an-danh-hoa", { headers: { authorization } })).status(), authorization).toBe(401);
  }
  const res = await request.get("/api/cron/an-danh-hoa", { headers: co });
  expect(res.status()).toBe(200);
  const json = await res.json();
  expect(json).toMatchObject({ ok: true, choKetThuc: expect.any(Number), quaHan: expect.any(Number), hoiThoaiDaXoa: 1 });
  expect(await docDb("SELECT id FROM hoi_thoai WHERE ma_bam = ?", [maBam])).toHaveLength(0);
  expect(json.choKetThuc).toBeGreaterThanOrEqual(0);
  expect(json.quaHan).toBe(0); // dữ liệu e2e mới tạo, chưa đơn nào quá 2 năm
  // Gọi lại ngay: không còn gì để làm.
  const lai = await (await request.get("/api/cron/an-danh-hoa", { headers: co })).json();
  expect(lai).toEqual({ ok: true, choKetThuc: 0, quaHan: 0, hoiThoaiDaXoa: 0 });
});

test("huy-qua-han: sai khoá 401; đúng khoá 200 {ok, daHuy}; email tổng kết ngày chỉ gửi một lần", async ({ request }) => {
  expect((await request.get("/api/cron/huy-qua-han")).status()).toBe(401);
  expect((await request.get("/api/cron/huy-qua-han", { headers: { authorization: "Bearer sai" } })).status()).toBe(401);

  await xoaThuTheoSuKien("tong_ket_ngay:");
  const soAdmin = Number((await docDb(`SELECT COUNT(*) AS n FROM "user" WHERE vai_tro = 'admin'`))[0].n);
  expect(soAdmin).toBeGreaterThan(0);

  const lan1 = await request.get("/api/cron/huy-qua-han", { headers: co });
  expect(lan1.status()).toBe(200);
  expect(await lan1.json()).toMatchObject({ ok: true, daHuy: expect.any(Number) });
  // Email gửi trong after(): chờ nó ghi log, mỗi admin đúng một thư.
  await expect.poll(() => demThuTheoSuKien("tong_ket_ngay:")).toBe(soAdmin);

  const thu = await docDb("SELECT su_kien, nguoi_nhan, tieu_de, kenh, trang_thai FROM log_thong_bao WHERE su_kien LIKE 'tong_ket_ngay:%'");
  expect(thu[0]).toMatchObject({ kenh: "email", trang_thai: "da_luu" });
  expect(String(thu[0].tieu_de)).toMatch(/^\[Tổng kết \d{2}\/\d{2}\/\d{4}\] \d+ đơn mới · /);
  // Khoá ngày là ngày hôm qua theo giờ Việt Nam.
  const homQuaVn = new Date(Date.now() + 7 * 3_600_000 - 86_400_000).toISOString().slice(0, 10);
  expect(String(thu[0].su_kien)).toBe(`tong_ket_ngay:${homQuaVn}`);

  // Lần 2 và 3: không thêm thư nào.
  for (let i = 0; i < 2; i++) {
    const lai = await request.get("/api/cron/huy-qua-han", { headers: co });
    expect(lai.status()).toBe(200);
  }
  await new Promise((r) => setTimeout(r, 1_500)); // after() chạy sau phản hồi; chờ đủ lâu để chắc chắn không có thư thừa
  expect(await demThuTheoSuKien("tong_ket_ngay:")).toBe(soAdmin);
});
