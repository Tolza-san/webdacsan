import { devices, expect, test, type Page } from "@playwright/test";

// Màn hình đầu trang chủ: dải lợi ích (số tiền từ Cấu hình mẫu: ship từ 20.000đ, miễn phí từ 500.000đ)
// và tiêu đề Danh mục đầu ló vào màn hình đầu để khách biết còn nội dung bên dưới.

test("máy tính 1440×900: dải lợi ích ở đầu trang, tiêu đề Danh mục đầu ló vào màn hình đầu", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const loiIch = page.getByRole("list", { name: "Lợi ích khi mua" });
  await expect(loiIch.getByRole("listitem")).toHaveText([/^Ship từ 20\.000/, /^Miễn phí ship từ 500\.000/, "Kiểm hàng khi nhận"]);
  // Một hàng: cả dải cao không quá 48px.
  expect((await loiIch.boundingBox())!.height).toBeLessThanOrEqual(48);

  const tieuDe = page.locator("h2:visible");
  await expect(tieuDe.first()).toHaveText("Hộp quà biếu");
  // Tiêu đề kế tiếp (Danh mục đầu) bắt đầu trong màn hình đầu, chừa ít nhất 24px để thấy rõ.
  const dau = (await tieuDe.nth(1).boundingBox())!;
  expect(dau.y).toBeLessThan(900 - 24);
});

test.describe("điện thoại", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("dải lợi ích 3 cột không tràn ngang, mỗi ý tối đa 2 dòng", async ({ page }) => {
    await page.goto("/");
    const y = page.getByRole("list", { name: "Lợi ích khi mua" }).getByRole("listitem");
    await expect(y).toHaveCount(3);
    const hop = await Promise.all((await y.all()).map((e) => e.boundingBox()));
    // Cùng một hàng (cùng mép trên), mỗi ý = icon 16px + tối đa 2 dòng chữ 12px (≈ 52px).
    for (const h of hop) {
      expect(Math.abs(h!.y - hop[0]!.y)).toBeLessThanOrEqual(1);
      expect(h!.height).toBeLessThanOrEqual(54);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

/**
 * Mép dưới màn hình đầu (đỉnh thanh tab trên điện thoại) cắt ngang một khối nội dung: thấy ≥ 24px và còn
 * ≥ 16px bên dưới, không rơi vào khoảng trắng giữa hai khối (trang trông như đã hết).
 * `coDaiThongBao`: chèn dải cao 36px như "Cửa hàng sắp mở bán" của production (dữ liệu e2e bật Nhận đơn nên không có).
 */
async function khoiBiCatOMepDuoi(page: Page, coDaiThongBao: boolean) {
  return page.evaluate((coDai) => {
    if (coDai) {
      const d = document.createElement("div");
      d.style.height = "36px";
      document.body.prepend(d);
    }
    const thanhCoDinh = [...document.querySelectorAll("nav")]
      .filter((e) => getComputedStyle(e).position === "fixed" && e.getClientRects().length > 0)
      .map((e) => e.getBoundingClientRect().top);
    const day = Math.min(window.innerHeight, ...thanhCoDinh);
    const vung = [...document.querySelectorAll("main > div")].find((e) => e.getClientRects().length > 0);
    return [...(vung?.children ?? [])]
      .map((e) => e.getBoundingClientRect())
      .some((r) => r.top <= day - 24 && r.bottom >= day + 16);
  }, coDaiThongBao);
}

// Vùng xem thường gặp (đã trừ thanh trình duyệt). iPhone SE (568px) không đạt được mà không thu ảnh hộp quà
// thành dải mỏng: chấp nhận, máy này vẫn thấy thẻ hộp quà sau ló ở mép phải.
const MAN_HINH: [string, Parameters<typeof test.use>[0]][] = [
  ["1366×657", { viewport: { width: 1366, height: 657 } }],
  ["1280×720", { viewport: { width: 1280, height: 720 } }],
  ["1440×789", { viewport: { width: 1440, height: 789 } }],
  ["1440×900", { viewport: { width: 1440, height: 900 } }],
  ["1920×969", { viewport: { width: 1920, height: 969 } }],
  ["iPhone 14", (({ defaultBrowserType: _bo, ...d }) => d)(devices["iPhone 14"])],
  ["Galaxy S9+", (({ defaultBrowserType: _bo, ...d }) => d)(devices["Galaxy S9+"])],
  ["Pixel 7", (({ defaultBrowserType: _bo, ...d }) => d)(devices["Pixel 7"])],
];

for (const [ten, thietBi] of MAN_HINH) {
  test.describe(`mép dưới màn hình đầu ${ten}`, () => {
    test.use(thietBi);
    for (const coDai of [false, true]) {
      test(`cắt ngang nội dung${coDai ? ", có dải thông báo" : ""}`, async ({ page }) => {
        await page.goto("/");
        await expect(page.getByRole("list", { name: "Lợi ích khi mua" })).toBeVisible();
        expect(await khoiBiCatOMepDuoi(page, coDai)).toBe(true);
      });
    }
  });
}
