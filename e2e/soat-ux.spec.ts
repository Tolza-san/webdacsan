import { devices, expect, test, type Locator, type Page } from "@playwright/test";
import { NGUOI_NHAN, themVaoGio } from "./ho-tro/dat-don";

// Kết quả soát UX (ui-ux-pro-max, ưu tiên 1–5): vùng chạm ≥ 44px trên điện thoại, ô tìm kiếm 16px,
// con trỏ bàn tay cho nút, breadcrumb hiển thị trên máy tính, tải trước ảnh LCP trang chủ.

const TRA = "/dac-san/tra-tan-cuong-thai-nguyen";

async function caoItNhat44(o: Locator) {
  // Đo một lượt trong trình duyệt, bỏ phần tử đang ẩn: phần mua hàng được vẽ lại sau khi trang chạy JS
  // (bản tạm của Suspense bị ẩn đi), nên đo từng phần tử một có thể trúng bản vừa bị ẩn.
  const do1Luot = () =>
    o.evaluateAll((els) =>
      els.filter((e) => e.getClientRects().length > 0).map((e) => [e.textContent?.trim(), e.getBoundingClientRect().height] as const),
    );
  await expect.poll(async () => (await do1Luot()).length).toBeGreaterThan(0);
  for (const [ten, h] of await do1Luot()) expect(h, ten).toBeGreaterThanOrEqual(44);
}

const tranNgang = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

test.describe("điện thoại", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("chip danh mục, nút chọn miền, link và mục mở rộng ở footer cao ≥ 44px", async ({ page }) => {
    await page.goto("/");
    await caoItNhat44(page.getByRole("navigation", { name: "Danh mục" }).getByRole("link"));

    const footer = page.getByRole("contentinfo");
    const muc = footer.locator("summary", { hasText: "Chính sách & hỗ trợ" });
    await caoItNhat44(muc);
    await muc.click();
    await caoItNhat44(footer.getByRole("link").filter({ visible: true }));

    const danhMuc = await page.getByRole("navigation", { name: "Danh mục" }).getByRole("link").first().getAttribute("href");
    await page.goto(danhMuc!);
    await caoItNhat44(page.getByRole("navigation", { name: "Danh mục" }).getByRole("link"));

    await page.goto("/dia-danh");
    await caoItNhat44(page.getByRole("group", { name: "Chọn miền" }).getByRole("button"));
    expect(await tranNgang(page)).toBe(false);
  });

  test("trang Đặc sản: mục mở rộng và link Địa danh cao ≥ 44px; không có breadcrumb", async ({ page }) => {
    await page.goto(TRA);
    await caoItNhat44(page.locator("summary").filter({ visible: true }).filter({ hasNotText: "Chính sách" }));
    await caoItNhat44(page.getByRole("link", { name: "Thái Nguyên", exact: true }).filter({ visible: true }));
    await expect(page.getByRole("navigation", { name: "Đường dẫn" })).toBeHidden();
  });

  test("ô tìm kiếm chữ 16px (iPhone không tự phóng to); giỏ trống có nút Xem hộp quà", async ({ page }) => {
    await page.goto("/tim-kiem");
    const o = page.getByRole("main").getByRole("combobox", { name: "Từ khoá" });
    expect(await o.evaluate((e) => getComputedStyle(e).fontSize)).toBe("16px");

    await page.goto("/gio-hang");
    await caoItNhat44(page.getByRole("main").getByRole("link", { name: "Xem hộp quà" }));
  });
});

test.describe("điện thoại · thanh toán", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("nút Tiếp không khoá sẵn khi còn trống (bấm thì chỉ ra ô cần sửa); ô mã giảm giá 16px, cao 44px, có nhãn", async ({ page }) => {
    await themVaoGio(page);
    await page.goto("/thanh-toan");
    const tiep = page.getByRole("button", { name: "Tiếp: Giao hàng" });
    await expect(tiep).toBeVisible();
    await expect(tiep).not.toHaveAttribute("aria-disabled", "true");
    await expect(async () => {
      await tiep.click();
      await expect(page.getByLabel("Họ tên")).toHaveAttribute("aria-invalid", "true", { timeout: 1_500 });
    }).toPass();

    // Ô mã giảm giá nằm ở phần tóm tắt, hiện từ bước 2 trên điện thoại.
    await page.getByLabel("Họ tên").fill(NGUOI_NHAN.hoTen);
    await page.getByLabel("Số điện thoại").fill(NGUOI_NHAN.sdt);
    await page.getByLabel("Email (nhận xác nhận đơn)").fill(NGUOI_NHAN.email);
    await tiep.click();
    const ma = page.getByLabel("Mã giảm giá").filter({ visible: true });
    await expect(ma).toBeVisible();
    expect(await ma.evaluate((e) => getComputedStyle(e).fontSize)).toBe("16px");
    await caoItNhat44(ma);
    await caoItNhat44(page.getByRole("button", { name: "Áp dụng" }).filter({ visible: true }));
  });
});

test("máy tính: nút có con trỏ bàn tay", async ({ page }) => {
  await page.goto(TRA);
  // Phần mua hàng có bản tạm của Suspense có thể còn trong DOM lúc đầu: chỉ lấy nút đang hiện.
  for (const nut of [page.getByRole("button", { name: /^Giỏ · / }), page.getByRole("button", { name: "Tăng số lượng" })]) {
    const hien = nut.filter({ visible: true });
    await expect(hien).toHaveCount(1);
    await expect.poll(() => hien.evaluate((e) => getComputedStyle(e).cursor)).toBe("pointer");
  }
});

test("máy tính: breadcrumb trang Đặc sản và Hộp quà đi được về trang trên", async ({ page }) => {
  await page.goto(TRA);
  const dd = page.getByRole("navigation", { name: "Đường dẫn" });
  await expect(dd.getByRole("link", { name: "Trang chủ" })).toHaveAttribute("href", "/");
  await expect(dd.locator('[aria-current="page"]')).toHaveText("Trà nõn tôm Tân Cương");
  await dd.getByRole("link").nth(1).click(); // Danh mục của món
  await expect(page).toHaveURL(/\/danh-muc\//);

  await page.goto("/hop-qua");
  await page.getByRole("link", { name: /^Hộp quà / }).first().click();
  await expect(page).toHaveURL(/\/hop-qua\/.+/);
  const ten = await page.getByRole("heading", { level: 1 }).textContent();
  await expect(page.getByRole("navigation", { name: "Đường dẫn" }).locator('[aria-current="page"]')).toHaveText(ten!);
  await page.getByRole("navigation", { name: "Đường dẫn" }).getByRole("link", { name: "Hộp quà" }).click();
  await expect(page).toHaveURL(/\/hop-qua$/);
});

test("trang chủ tải trước ảnh hộp quà đầu tiên (ảnh LCP)", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="preload"][as="image"]')).not.toHaveCount(0);
});
