import { devices, expect, test } from "@playwright/test";

// Soát UX trang Hộp quà (ui-ux-pro-max, ưu tiên 1–9): hộp Nổi bật đứng đầu như trang chủ, dòng "tiết kiệm"
// đọc được, tồn kho cùng màu với trang Đặc sản, mỗi hộp trên điện thoại là một tiêu đề.

test("máy tính: /hop-qua đặt hộp Nổi bật lên đầu, như trang chủ", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const noiBat = page.getByRole("region", { name: "Hộp quà" }).getByRole("link").filter({ hasText: "Nổi bật" });
  const ten = (await noiBat.getByRole("heading").textContent())!.trim();
  await page.goto("/hop-qua");
  await expect(page.locator("main h2").filter({ visible: true }).first()).toHaveText(ten);
});

test("máy tính: dòng mua lẻ · tiết kiệm · tồn kho cỡ ≥ 14px, \"tiết kiệm\" đậm hơn chữ thường", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const duongDan of ["/hop-qua", "/hop-qua/hop-qua-ba-mien"]) {
    await page.goto(duongDan);
    const tietKiem = page.getByText(/^tiết kiệm/).filter({ visible: true }).first();
    await expect(tietKiem).toBeVisible();
    const [coDong, dam] = await tietKiem.evaluate((e) => [
      parseFloat(getComputedStyle(e.closest("p")!).fontSize),
      Number(getComputedStyle(e).fontWeight),
    ]);
    expect(coDong, duongDan).toBeGreaterThanOrEqual(14);
    expect(dam, duongDan).toBeGreaterThanOrEqual(500);
  }
});

test("máy tính: \"Còn hàng\" của Hộp quà cùng màu với trang Đặc sản", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mau = () => page.getByText("Còn hàng", { exact: true }).filter({ visible: true }).first().evaluate((e) => getComputedStyle(e).color);
  await page.goto("/dac-san/tra-tan-cuong-thai-nguyen");
  // Phần mua được vẽ lại sau khi chạy JS: đo qua poll để không trúng phần tử vừa bị thay.
  // Giữ giá trị đo được ngay trong poll (đọc lại lần nữa có thể trúng phần tử đã bị thay → "").
  let mauDacSan = "";
  await expect.poll(async () => (mauDacSan = await mau().catch(() => ""))).not.toBe("");
  await page.goto("/hop-qua");
  await expect.poll(mau).toBe(mauDacSan);
});

test.describe("điện thoại", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("/hop-qua: mỗi hộp là một tiêu đề cấp 2", async ({ page }) => {
    await page.goto("/hop-qua");
    const the = page.locator("main a[href^='/hop-qua/']").filter({ visible: true });
    await expect(the.first()).toBeVisible();
    const soThe = await the.count();
    expect(soThe).toBeGreaterThan(0);
    await expect(page.getByRole("heading", { level: 2 }).filter({ visible: true })).toHaveCount(soThe);
  });
});

// Trang chi tiết trên điện thoại: nút mua nằm trong màn hình đầu (trên thanh tab), kể cả khi có dải
// "Cửa hàng sắp mở bán" 36px như production (dữ liệu e2e bật Nhận đơn nên chèn giả lập). iPhone SE (568px)
// chấp nhận không đạt, như trang chủ.
for (const may of ["iPhone 14", "Galaxy S9+", "Pixel 7"] as const) {
  test.describe(`chi tiết Hộp quà ${may}`, () => {
    const { defaultBrowserType: _bo, ...thietBi } = devices[may];
    test.use(thietBi);
    for (const coDai of [false, true]) {
      test(`nút mua thấy ngay${coDai ? ", có dải thông báo" : ""}`, async ({ page }) => {
        await page.goto("/hop-qua/hop-qua-ba-mien");
        await expect(page.getByRole("button", { name: "Thêm vào giỏ" }).filter({ visible: true })).toBeVisible();
        const [day, mepTab] = await page.evaluate((coDai) => {
          if (coDai) {
            const d = document.createElement("div");
            d.style.height = "36px";
            document.body.prepend(d);
          }
          const nut = [...document.querySelectorAll("main button")].find((b) => b.textContent?.includes("Thêm vào giỏ") && b.getClientRects().length > 0)!;
          const tab = [...document.querySelectorAll("nav")].find((n) => getComputedStyle(n).position === "fixed" && n.getClientRects().length > 0)!;
          return [nut.getBoundingClientRect().bottom, tab.getBoundingClientRect().top];
        }, coDai);
        expect(day).toBeLessThanOrEqual(mepTab);
      });
    }
    test("mô tả đầy đủ có ở mục Giới thiệu", async ({ page }) => {
      await page.goto("/hop-qua/hop-qua-ba-mien");
      await expect(page.getByRole("heading", { name: "Giới thiệu" })).toBeVisible();
    });
  });
}
