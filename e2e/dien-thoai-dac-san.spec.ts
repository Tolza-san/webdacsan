import { devices, expect, test } from "@playwright/test";

// Trang Đặc sản trên điện thoại (mục 11.2): bộ ảnh vuốt ngang, Quy cách từng dòng kèm giá, thanh mua dính đáy.
const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
test.use(pixel7);

const TRA = "/dac-san/tra-tan-cuong-thai-nguyen"; // 3 Quy cách đều còn hàng
const HET_HANG = "/dac-san/mam-tom-chua-hue"; // mọi Quy cách hết hàng

test("chọn Quy cách, cuộn xuống rồi mua từ thanh dính đáy", async ({ page }) => {
  await page.goto(TRA);
  const thanhMua = page.getByRole("region", { name: "Mua nhanh" });
  await expect(page.getByRole("button", { name: "Thêm vào giỏ" })).toBeInViewport();
  await expect(thanhMua).toHaveCount(0);

  // Mỗi Quy cách một dòng, có giá riêng.
  await expect(page.getByRole("radio")).toHaveCount(3);
  await page.getByText("Gói 200g", { exact: true }).filter({ visible: true }).click();
  await expect(page.getByRole("radio", { name: /^Gói 200g.*đ$/ })).toBeChecked();
  await expect(page).toHaveURL(/quy-cach=/);
  await page.getByRole("button", { name: "Tăng số lượng" }).click();

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(thanhMua).toBeVisible();
  await expect(thanhMua).toContainText("Gói 200g × 2");
  // Nằm ngay trên thanh tab, không bị đè.
  const tab = page.getByRole("navigation", { name: "Điều hướng" });
  const hopMua = (await thanhMua.boundingBox())!;
  expect(hopMua.y + hopMua.height).toBeLessThanOrEqual((await tab.boundingBox())!.y + 1);

  await thanhMua.getByRole("button", { name: "Thêm vào giỏ" }).click();
  await expect(thanhMua).toContainText("Đã thêm vào giỏ");
  await expect(tab.getByRole("link", { name: /Giỏ/ })).toContainText("2");

  // Cuộn lên lại thì thanh mua ẩn đi.
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(thanhMua).toHaveCount(0);
});

test("hết hàng thì không có thanh mua", async ({ page }) => {
  const cuon = async () => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.getByRole("button", { name: /Hết hàng/ })).not.toBeInViewport();
    await page.waitForTimeout(500); // đủ để IntersectionObserver báo
    await expect(page.getByRole("region", { name: "Mua nhanh" })).toHaveCount(0);
  };
  await page.goto(HET_HANG);
  await cuon();
});

test("ảnh: chạm mở xem cả tấm; thông tin: 3 dòng luôn hiện, mở được nhiều mục cùng lúc", async ({ page }) => {
  await page.goto(TRA);
  // Bộ ảnh là một vùng có tên; mỗi ảnh nói vị trí "Ảnh i/n" (mục a11y 12).
  const boAnh = page.getByRole("region", { name: "Ảnh sản phẩm" });
  const nutAnh = boAnh.getByRole("button", { name: /^Ảnh \d\/\d, xem cả ảnh/ });
  await expect(nutAnh).toHaveCount(2);
  await expect(nutAnh.nth(1)).toHaveAccessibleName(/^Ảnh 2\/2, xem cả ảnh: /);
  await nutAnh.first().click();
  const hop = page.getByRole("dialog", { name: "Ảnh phóng to" });
  await expect(hop.getByRole("img")).toBeVisible();
  await hop.getByRole("button", { name: "Đóng" }).click();
  await expect(hop).toBeHidden();

  const xuatXu = page.getByRole("term").filter({ hasText: "Xuất xứ" }).filter({ visible: true });
  await expect(xuatXu).toHaveCount(1); // mục Nhãn chưa mở
  await page.getByText("Thông tin nhãn", { exact: true }).click();
  await expect(xuatXu).toHaveCount(2);
  await expect(page.locator("details", { hasText: "Câu chuyện" })).toHaveAttribute("open");

  // Không tràn ngang.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
});

test("bàn phím: mở ảnh phóng to bằng Enter, nút Đóng có focus và vòng focus vàng đồng trên nền đen; Esc đóng, focus về nút ảnh", async ({ page }) => {
  await page.goto(TRA);
  const nutAnh = page.getByRole("button", { name: /^Ảnh 1\/\d, xem cả ảnh/ }).first();
  const hop = page.getByRole("dialog", { name: "Ảnh phóng to" });
  await expect(async () => {
    await nutAnh.focus();
    await page.keyboard.press("Enter");
    await expect(hop).toBeVisible({ timeout: 1_500 });
  }).toPass();
  const dong = hop.getByRole("button", { name: "Đóng" });
  await expect(dong).toBeFocused();
  // Vòng focus màu vàng đồng (--color-gold #d4a84b), không phải xanh than trên nền đen.
  expect(await dong.evaluate((e) => getComputedStyle(e).outlineColor)).toBe("rgb(212, 168, 75)");
  await page.keyboard.press("Escape");
  await expect(hop).toBeHidden();
  await expect(nutAnh).toBeFocused();
});
