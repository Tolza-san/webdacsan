import { devices, expect, test, type Page } from "@playwright/test";

// Khung nội dung trang bán hàng (phương án 3b): 1152px dưới 1280px; từ 1280px nới tới 1440px, chừa lề ≥ 32px.
// Header, dải Hộp quà và băng Danh mục cùng một lề; 4 thẻ Danh mục lấp đầy bề ngang khung từ 1280px.

/** Mép trái/phải của các khung đang hiện trên trang chủ (header, dải Hộp quà, băng Danh mục đầu). */
async function doKhung(page: Page) {
  return page.evaluate(() => {
    const hien = (e: Element | null) => (e && e.getClientRects().length > 0 ? e : null);
    const r = (e: Element | null) => {
      const b = e!.getBoundingClientRect();
      return { trai: Math.round(b.left), phai: Math.round(b.right), rong: Math.round(b.width) };
    };
    const header = [...document.querySelectorAll("header > div")].find((e) => hien(e))!;
    const hopQua = document.querySelector("section[aria-labelledby='tieu-de-hop-qua']");
    const banhMut = [...document.querySelectorAll("main section")].find((s) => hien(s) && s.querySelector("h2")?.textContent === "Bánh & mứt kẹo")!;
    return { header: r(header), hopQua: hien(hopQua) ? r(hopQua) : null, danhMuc: r(banhMut) };
  });
}

for (const [rong, khung, le] of [
  [1776, 1440, 168],
  [1920, 1440, 240],
  [1366, 1302, 32],
  [1280, 1216, 32],
  [1200, 1152, 24],
  [1024, 1024, 0],
] as const) {
  test(`máy tính ${rong}px: khung ${khung}px, lề trái ${le}px, header/Hộp quà/Danh mục thẳng hàng`, async ({ page }) => {
    await page.setViewportSize({ width: rong, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Hộp quà biếu" })).toBeVisible();
    const k = await doKhung(page);
    expect(k.header).toEqual({ trai: le, phai: le + khung, rong: khung });
    expect(k.hopQua).toEqual(k.header);
    expect(k.danhMuc).toEqual(k.header);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test("máy tính 1776px: 4 thẻ băng Danh mục lấp đầy bề ngang khung", async ({ page }) => {
  await page.setViewportSize({ width: 1776, height: 900 });
  await page.goto("/");
  const hang = page.locator("main section", { has: page.getByRole("heading", { name: "Bánh & mứt kẹo" }) }).locator(".no-scrollbar");
  const [hop, the] = await Promise.all([hang.boundingBox(), hang.locator("> *").evaluateAll((ds) => ds.map((d) => d.getBoundingClientRect().right))]);
  expect(the).toHaveLength(4);
  // Thẻ cuối chạm mép phải hàng (trừ px-4 của section đã nằm ngoài hàng).
  expect(Math.abs(the[3] - (hop!.x + hop!.width))).toBeLessThanOrEqual(2);
});

test.describe("điện thoại", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("khung không đổi: rộng hết màn hình", async ({ page }) => {
    await page.goto("/dac-san/keo-dua-ben-tre");
    const rong = await page.locator("main > div").filter({ visible: true }).first().evaluate((e) => Math.round(e.getBoundingClientRect().width));
    expect(rong).toBe(412);
  });
});
