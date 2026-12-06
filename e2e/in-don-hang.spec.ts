import { expect, test } from "@playwright/test";
import { dienThongTinToiXemLai, datHangCod, NGUOI_NHAN } from "./ho-tro/dat-don";
import { docDb, docDon } from "./ho-tro/db";

// Bản in đơn hàng /don-hang/[token]/in (mục 5.5, 9.2): đủ nội dung hợp đồng như email xác nhận.
// Giỏ gồm một Hộp quà (để thấy thành phần) + một Quy cách lẻ, áp mã GIAM30K.
const KHOA_GIO = "gio-hang:v1";

test("Bản in có Mã đơn, hàng đặt (kèm thành phần Hộp quà), tiền, người nhận, người bán, chính sách; ẩn khung cửa hàng khi in", async ({ page, context }) => {
  await page.goto("/gio-hang");
  await page.evaluate(
    (k) =>
      localStorage.setItem(
        k,
        JSON.stringify([
          { loai: "hop_qua", hopQua: "hop-qua-ba-mien", soLuong: 1 },
          { loai: "quy_cach", dacSan: "me-xung-hue", quyCach: "hop-250g", soLuong: 2 },
        ]),
      ),
    KHOA_GIO,
  );
  await dienThongTinToiXemLai(page, "cod", `in.${Date.now().toString(36)}@example.com`);
  const tomTat = page.getByRole("complementary");
  await tomTat.getByLabel("Mã giảm giá").fill("GIAM30K");
  await tomTat.getByRole("button", { name: "Áp dụng" }).click();
  await expect(tomTat.getByText("Đã áp dụng mã")).toBeVisible();
  const { maDon, url } = await datHangCod(page);
  const don = await docDon(maDon);
  expect(don.tienGiam).toBe(30_000);

  // Mở bản in từ nút "In / Lưu PDF" trên trang đơn (mở tab mới).
  const [tab] = await Promise.all([context.waitForEvent("page"), page.getByRole("link", { name: "In / Lưu PDF" }).click()]);
  await tab.waitForLoadState();
  expect(tab.url()).toBe(`${url}/in`);
  await expect(tab.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

  const bai = tab.locator("article");
  await expect(bai).toContainText(`Đơn hàng ${maDon}`);
  // Hàng đặt: tên, Quy cách, đơn giá × số lượng, thành tiền; Hộp quà liệt kê thành phần.
  await expect(bai).toContainText("Hộp quà Ba Miền");
  await expect(bai).toContainText(/•\s.+×\s\d+/);
  await expect(bai).toContainText("Mè xửng Huế – Hộp 250g");
  await expect(bai).toContainText("45.000đ × 2");
  await expect(bai).toContainText("90.000đ");
  await expect(bai.getByText("Tiền hàng")).toBeVisible();
  await expect(bai).toContainText("Giảm giá GIAM30K");
  await expect(bai).toContainText("-30.000đ");
  await expect(bai).toContainText("Giá đã gồm thuế.");
  // Số tổng khớp DB.
  const dinhDang = (n: number) => `${n}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "đ";
  await expect(bai.locator("dl > div").filter({ hasText: /^Tổng/ })).toContainText(dinhDang(don.tongTien));
  await expect(bai.locator("dl > div").filter({ hasText: /^Phí ship/ })).toContainText(dinhDang(don.phiShip));

  // Người nhận và phương thức thanh toán.
  const nhan = bai.locator("h2", { hasText: "Người nhận" }).locator("xpath=following-sibling::p[1]");
  await expect(nhan).toContainText(NGUOI_NHAN.hoTen);
  await expect(nhan).toContainText(NGUOI_NHAN.sdt);
  await expect(nhan).toContainText("12 Đường Kiểm Thử");
  await expect(nhan).toContainText("COD");

  // Người bán: lấy từ Cấu hình cửa hàng (thông tin pháp lý).
  const [ph] = await docDb("SELECT phap_ly_ten_chu_the AS ten, phap_ly_dia_chi AS dc, phap_ly_mst AS mst, phap_ly_sdt AS sdt, phap_ly_email AS email FROM cau_hinh_cua_hang WHERE id = 1");
  const ban = bai.locator("h2", { hasText: "Người bán" }).locator("xpath=following-sibling::p[1]");
  for (const v of [ph.ten, ph.dc, `MST: ${ph.mst}`, ph.sdt, ph.email]) await expect(ban).toContainText(String(v));

  // Chính sách đã đồng ý (kèm số phiên bản) + khiếu nại.
  await expect(bai).toContainText("Giải quyết khiếu nại:");
  await expect(bai).toContainText(/\(phiên bản \d+\)/);
  await expect(bai.getByRole("heading", { name: "Giao hàng, đổi trả, huỷ đơn" })).toBeVisible();

  // Nút In gọi window.print (chặn để không mở hộp thoại in).
  await tab.evaluate(() => {
    (window as unknown as { __daIn: number }).__daIn = 0;
    window.print = () => void ((window as unknown as { __daIn: number }).__daIn += 1);
  });
  await tab.getByRole("button", { name: "In / Lưu PDF" }).click();
  expect(await tab.evaluate(() => (window as unknown as { __daIn: number }).__daIn)).toBe(1);

  // Chế độ in: ẩn header, footer, thanh tab và nút In; vẫn còn nội dung đơn.
  await tab.emulateMedia({ media: "print" });
  await expect(tab.getByRole("button", { name: "In / Lưu PDF" })).toBeHidden();
  await expect(tab.getByRole("navigation")).toHaveCount(0);
  await expect(tab.getByRole("banner")).toBeHidden();
  await expect(tab.getByRole("contentinfo")).toBeHidden();
  await expect(bai).toContainText(`Đơn hàng ${maDon}`);
});

test("Token sai hoặc không có thật: không lộ đơn nào, hiện trang không tìm thấy", async ({ page }) => {
  for (const token of ["abc", "khong-ton-tai-khong-ton-tai-khong-ton-tai", "a".repeat(30), "../../admin"]) {
    await page.goto(`/don-hang/${encodeURIComponent(token)}/in`);
    await expect(page.getByRole("heading", { level: 1, name: "Không tìm thấy trang" }), token).toBeVisible();
    await expect(page.locator("article")).toHaveCount(0);
  }
});
