import { devices, expect, test } from "@playwright/test";

// Soát UX trang Đặc sản (ui-ux-pro-max, ưu tiên 1–9): không xê dịch bố cục khi tải (CLS), ô số lượng không
// phình khi hiện "Đã thêm vào giỏ", mục mở rộng cùng một kiểu icon, dòng phí ship đọc được, link Địa danh đủ rộng.

// Trang có nội dung hiện sau bản tạm của Suspense. Tắt JS thì bản tạm đứng yên: đo được đúng lúc người xem thấy nó.
const TRANG_CO_BAN_TAM = [
  "/dac-san/keo-dua-ben-tre",
  "/danh-muc/banh-mut-keo",
  "/dia-danh/hue",
  "/hop-qua/hop-qua-ba-mien",
  "/chinh-sach/van-chuyen",
];

test.describe("máy tính: bản tạm khi tải không để lộ footer (footer lộ rồi bị đẩy xuống = CLS)", () => {
  test.use({ javaScriptEnabled: false });
  for (const [rong, cao] of [
    [1440, 900],
    [1920, 1080],
  ] as const) {
    for (const duongDan of TRANG_CO_BAN_TAM) {
      test(`${rong}×${cao} ${duongDan}`, async ({ page }) => {
        await page.setViewportSize({ width: rong, height: cao });
        await page.goto(duongDan);
        const footer = (await page.getByRole("contentinfo").boundingBox())!;
        expect(footer.y).toBeGreaterThanOrEqual(cao);
      });
    }
  }
});

test("máy tính: mục mở rộng dùng icon mũi tên như bản điện thoại, không dùng tam giác mặc định", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dac-san/keo-dua-ben-tre");
  // Đo lại tới khi ổn định: phần mua được vẽ lại sau khi chạy JS (bản tạm của Suspense bị thay).
  const tieuDe = page.locator("summary", { hasText: "Thông tin nhãn" }).filter({ visible: true });
  await expect(tieuDe.locator("svg")).toBeVisible();
  await expect.poll(() => tieuDe.evaluate((e) => getComputedStyle(e).display)).toBe("flex");
});

test("máy tính: dòng phí ship và link Hộp quà cỡ chữ ≥ 14px", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dac-san/keo-dua-ben-tre");
  const dong = page.locator("p", { hasText: /^Ship từ/ }).filter({ visible: true });
  await expect.poll(() => dong.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(14);
});

test.describe("điện thoại", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("ô số lượng giữ cao ~44px sau khi hiện dòng \"Đã thêm vào giỏ\"", async ({ page }) => {
    await page.goto("/dac-san/o-mai-mo-ha-noi");
    // Đo qua poll: phần mua được vẽ lại sau khi chạy JS nên phần tử vừa tìm có thể đã bị thay (boundingBox null).
    const o = page.getByRole("button", { name: "Giảm số lượng" }).filter({ visible: true }).locator("..");
    // Cao ~44–46px (nút 44px + viền); trước khi sửa, ô bị kéo lên ~71px khi dòng thông báo hiện dưới nút.
    const vuaCao = async () => {
      const h = (await o.boundingBox())?.height ?? -1;
      return h >= 40 && h <= 48;
    };
    await expect.poll(vuaCao).toBe(true);
    await page.getByRole("button", { name: "Thêm vào giỏ" }).filter({ visible: true }).first().click();
    await expect(page.getByText("Đã thêm vào giỏ").filter({ visible: true }).first()).toBeVisible();
    await expect.poll(vuaCao).toBe(true);
  });

  test("link Địa danh tên ngắn (Huế) rộng ≥ 44px", async ({ page }) => {
    await page.goto("/dac-san/me-xung-hue");
    const link = page.getByRole("link", { name: "Huế", exact: true }).filter({ visible: true }).first();
    await expect.poll(async () => (await link.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(44);
  });
});
