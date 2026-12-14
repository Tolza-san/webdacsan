import { devices, expect, test } from "@playwright/test";

// Trang chủ: khối "Đặc sản theo Địa danh" (Bắc/Trung/Nam, ảnh bìa, link từng Địa danh) và
// điện thoại ngắt lưới Gợi ý bằng khối đó, cuối trang có lối đi tiếp.

test("máy tính: khối Địa danh nằm sau 2 băng Danh mục đầu, mỗi miền một thẻ, link tới từng Địa danh", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const tieuDe = await page.locator("h2:visible").allTextContents();
  const viTri = tieuDe.indexOf("Đặc sản theo Địa danh");
  // Hộp quà biếu, Danh mục 1, Danh mục 2, rồi khối Địa danh.
  expect(viTri).toBe(3);
  expect(tieuDe.length).toBeGreaterThan(viTri + 1);

  const khoi = page.getByRole("region", { name: "Đặc sản theo Địa danh" }).filter({ visible: true });
  for (const mien of ["Miền Bắc", "Miền Trung", "Miền Nam"]) await expect(khoi.getByText(mien, { exact: true })).toBeVisible();
  await expect(khoi.getByRole("link", { name: "Mọi địa danh" })).toHaveAttribute("href", "/dia-danh");
  const hue = khoi.getByRole("link", { name: /^Huế \d+ món$/ });
  await expect(hue).toHaveAttribute("href", "/dia-danh/hue");
  await hue.click();
  await expect(page).toHaveURL(/\/dia-danh\/hue$/);
});

test.describe("điện thoại", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("lưới Gợi ý 6 món, rồi khối Địa danh vuốt ngang, rồi Thêm gợi ý; cuối trang có lối đi tiếp", async ({ page }) => {
    await page.goto("/");
    const tieuDe = await page.locator("h2:visible").allTextContents();
    expect(tieuDe.slice(tieuDe.indexOf("Gợi ý cho bạn"))).toEqual(["Gợi ý cho bạn", "Đặc sản theo Địa danh", "Thêm gợi ý"]);

    const goiY = page.getByRole("heading", { name: "Gợi ý cho bạn" }).locator("xpath=..");
    await expect(goiY.getByRole("link")).toHaveCount(6);

    const dai = page.getByRole("region", { name: "Địa danh", exact: true });
    await dai.scrollIntoViewIfNeeded();
    await expect(dai.getByText("Miền Bắc", { exact: true })).toBeInViewport();
    await dai.getByRole("button", { name: "Địa danh sau" }).click();
    await expect(dai.getByText("Miền Trung", { exact: true })).toBeInViewport();

    const cuoi = page.getByRole("navigation", { name: "Khám phá thêm" });
    await expect(cuoi.getByRole("link", { name: "Khám phá theo Địa danh" })).toHaveAttribute("href", "/dia-danh");
    await expect(cuoi.getByRole("link", { name: "Mọi hộp quà" })).toHaveAttribute("href", "/hop-qua");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});
