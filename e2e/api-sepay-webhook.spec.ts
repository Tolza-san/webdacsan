import { expect, test } from "@playwright/test";
import { khachDatDon } from "./ho-tro/dat-don";
import { canKiemTraDon, demGiaoDich, docDb, ghiDb, tongTienDon, trangThaiDon } from "./ho-tro/db";
import { KHOA_SEPAY } from "./ho-tro/sepay";
import { taoIdGiaLap } from "../src/lib/dev/gia-lap-sepay";

// Webhook SePay ở mức HTTP (mục 6.2): xác thực API Key, body sai định dạng, giao dịch trùng id (idempotent).
// Không cần trình duyệt: dùng `request` của Playwright.
const DUONG_DAN = "/api/webhook/sepay";

const thanThuong = (id: number, over: Record<string, unknown> = {}) => ({
  id,
  gateway: "Vietcombank",
  transactionDate: "2026-01-05 10:00:00",
  accountNumber: "0123456789",
  code: null,
  content: "chuyen tien khong ghi ma",
  transferType: "in",
  transferAmount: 12_000,
  accumulated: 0,
  subAccount: "",
  referenceCode: `FT${id}`,
  description: "BankAPINotify",
  ...over,
});

const co = (khoa: string = KHOA_SEPAY) => ({ authorization: `Apikey ${khoa}`, "content-type": "application/json" });

test.describe("xác thực", () => {
  test("thiếu hoặc sai API Key đều 401 và không ghi giao dịch", async ({ request }) => {
    const id = taoIdGiaLap();
    const body = thanThuong(id);
    const truocTong = Number((await docDb("SELECT COUNT(*) AS n FROM giao_dich_chuyen_khoan"))[0].n);

    const khong = await request.post(DUONG_DAN, { data: body });
    expect(khong.status()).toBe(401);
    expect(await khong.json()).toEqual({ success: false });

    for (const authorization of ["Apikey sai-khoa", `Bearer ${KHOA_SEPAY}`, KHOA_SEPAY, "Apikey ", `apikey ${KHOA_SEPAY}`]) {
      const res = await request.post(DUONG_DAN, { data: body, headers: { authorization } });
      expect(res.status(), `Authorization: "${authorization}"`).toBe(401);
    }
    expect(await demGiaoDich(`sepay:${id}`)).toBe(0);
    expect(Number((await docDb("SELECT COUNT(*) AS n FROM giao_dich_chuyen_khoan"))[0].n)).toBe(truocTong);
  });

  test("khoá đúng nhưng sai phương thức (GET) bị từ chối, không 200", async ({ request }) => {
    const res = await request.get(DUONG_DAN, { headers: co() });
    expect(res.status()).toBe(405);
  });
});

test.describe("body sai định dạng", () => {
  test("JSON hỏng → 400", async ({ request }) => {
    const res = await request.post(DUONG_DAN, { headers: co(), data: "{khong phai json" });
    expect(res.status()).toBe(400);
    expect(await res.json()).toMatchObject({ success: false });
  });

  test("body rỗng → 400", async ({ request }) => {
    const res = await request.post(DUONG_DAN, { headers: co(), data: "" });
    expect(res.status()).toBe(400);
  });

  test("thiếu trường bắt buộc, số tiền âm/lẻ/chữ, ngày sai dạng, transferType lạ → 400 và không ghi giao dịch", async ({ request }) => {
    const id = taoIdGiaLap();
    const hong: [string, Record<string, unknown>][] = [
      ["thiếu id", { id: undefined }],
      ["id là chữ", { id: "abc" }],
      ["số tiền âm", { transferAmount: -1 }],
      ["số tiền lẻ", { transferAmount: 10.5 }],
      ["số tiền là chữ", { transferAmount: "12000" }],
      ["ngày sai dạng", { transactionDate: "05/01/2026" }],
      ["transferType lạ", { transferType: "sideways" }],
      ["thiếu nội dung", { content: undefined }],
      ["nội dung quá dài", { content: "x".repeat(1001) }],
    ];
    for (const [ten, over] of hong) {
      const res = await request.post(DUONG_DAN, { headers: co(), data: thanThuong(id, over) });
      expect(res.status(), ten).toBe(400);
    }
    for (const rac of [null, 5, "chuoi", [], [thanThuong(id)]]) {
      const res = await request.post(DUONG_DAN, { headers: co(), data: JSON.stringify(rac) });
      expect(res.status(), `body ${JSON.stringify(rac)}`).toBe(400);
    }
    expect(await demGiaoDich(`sepay:${id}`)).toBe(0);
  });
});

test.describe("giao dịch hợp lệ", () => {
  test("tiền ra (out) → 200 success nhưng không ghi gì", async ({ request }) => {
    const id = taoIdGiaLap();
    const res = await request.post(DUONG_DAN, { headers: co(), data: thanThuong(id, { transferType: "out" }) });
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(await demGiaoDich(`sepay:${id}`)).toBe(0);
  });

  test("id dạng chuỗi số được chấp nhận; giao dịch không có Mã đơn vào Chưa khớp", async ({ request }) => {
    const id = taoIdGiaLap();
    const res = await request.post(DUONG_DAN, { headers: co(), data: thanThuong(id, { id: String(id) }) });
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    const dong = await docDb("SELECT ket_qua, don_id FROM giao_dich_chuyen_khoan WHERE id_giao_dich = ?", [`sepay:${id}`]);
    expect(dong).toHaveLength(1);
    expect(dong[0]).toMatchObject({ ket_qua: "chua_khop", don_id: null });
  });

  test("gửi trùng cùng id (kể cả gửi đồng thời): chỉ một giao dịch, đơn không bị xử lý hai lần", async ({ page, request }) => {
    const { maDon } = await khachDatDon(page, "vietqr", `webhook.${Date.now().toString(36)}@example.com`);
    const tong = await tongTienDon(maDon);
    const id = taoIdGiaLap();
    const body = thanThuong(id, { content: `${maDon} chuyen tien`, transferAmount: tong });

    const dong = await Promise.all(Array.from({ length: 4 }, () => request.post(DUONG_DAN, { headers: co(), data: body })));
    for (const r of dong) {
      expect(r.status()).toBe(200);
      expect(await r.json()).toEqual({ success: true });
    }
    expect(await demGiaoDich(`sepay:${id}`)).toBe(1);
    expect(await trangThaiDon(maDon)).toEqual({ trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan" });
    // Chỉ một dòng nhật ký "nhận tiền" và một email "đã nhận thanh toán".
    const nhatKy = await docDb("SELECT COUNT(*) AS n FROM nhat_ky_don WHERE don_id = (SELECT id FROM don_hang WHERE ma_don = ?) AND loai = 'nhan_tien'", [maDon]);
    expect(Number(nhatKy[0].n)).toBe(1);

    // Gửi lại sau đó cũng vẫn trùng, không đổi gì và không gắn cờ.
    const lai = await request.post(DUONG_DAN, { headers: co(), data: body });
    expect(lai.status()).toBe(200);
    expect(await demGiaoDich(`sepay:${id}`)).toBe(1);
    expect(await canKiemTraDon(maDon)).toBe(false);
    await expect
      .poll(async () => Number((await docDb("SELECT COUNT(*) AS n FROM log_thong_bao WHERE su_kien = 'nhan_tien_tu_dong' AND kenh = 'email' AND don_id = (SELECT id FROM don_hang WHERE ma_don = ?)", [maDon]))[0].n))
      .toBe(1);
  });

  test("lỗi DB giữa chừng → 500 để SePay gửi lại; lần gửi lại tự xác nhận đơn bình thường", async ({ page, request }) => {
    const { maDon } = await khachDatDon(page, "vietqr", `webhook.loi.${Date.now().toString(36)}@example.com`);
    const tong = await tongTienDon(maDon);
    const donId = Number((await docDb("SELECT id FROM don_hang WHERE ma_don = ?", [maDon]))[0].id);
    const id = taoIdGiaLap();
    const body = thanThuong(id, { content: `${maDon} chuyen tien`, transferAmount: tong });

    // Giả lập lỗi ở bước cuối của transaction (ghi Nhật ký đơn), chỉ với đơn này.
    const trigger = `loi_gia_${donId}`;
    await ghiDb(`CREATE TRIGGER ${trigger} BEFORE INSERT ON nhat_ky_don WHEN NEW.don_id = ${donId} BEGIN SELECT RAISE(ABORT, 'lỗi giả'); END`);
    try {
      const loi = await request.post(DUONG_DAN, { headers: co(), data: body });
      expect(loi.status()).toBe(500);
      expect(await demGiaoDich(`sepay:${id}`)).toBe(0);
      expect(await trangThaiDon(maDon)).toEqual({ trangThaiDon: "cho_xac_nhan", trangThaiThanhToan: "chua_thanh_toan" });
    } finally {
      await ghiDb(`DROP TRIGGER IF EXISTS ${trigger}`);
    }

    const lai = await request.post(DUONG_DAN, { headers: co(), data: body });
    expect(lai.status()).toBe(200);
    expect(await lai.json()).toEqual({ success: true });
    expect(await demGiaoDich(`sepay:${id}`)).toBe(1);
    expect(await trangThaiDon(maDon)).toEqual({ trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan" });
    expect(await canKiemTraDon(maDon)).toBe(false);
  });
});
