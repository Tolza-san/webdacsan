import { devices, expect, test, type Locator } from "@playwright/test";
import { datGio } from "./ho-tro/dat-don";
import { SLUG_DAC_SAN, SLUG_QUY_CACH } from "./ho-tro/db";

// Nút giỏ nổi bật: máy tính là nút tròn vàng đồng trên header, điện thoại là tab Giỏ sáng vàng khi có hàng;
// số đếm nảy một lần khi thêm vào giỏ (không nảy khi tải trang).

const TRA = "/dac-san/tra-tan-cuong-thai-nguyen";

const khongChong = async (a: Locator, b: Locator) => {
  const x = (await a.boundingBox())!;
  const y = (await b.boundingBox())!;
  const chong = x.x < y.x + y.width && y.x < x.x + x.width && x.y < y.y + y.height && y.y < x.y + x.height;
  expect(chong).toBe(false);
};

for (const rong of [768, 1024, 1280]) {
  test(`máy tính ${rong}px: nút giỏ vàng đồng, giỏ 2 chữ số không đè mục nào trên header`, async ({ page }) => {
    await page.setViewportSize({ width: rong, height: 800 });
    await page.goto("/");
    await datGio(page, [{ dacSan: SLUG_DAC_SAN, quyCach: SLUG_QUY_CACH, soLuong: 12 }]);
    await page.reload();
    const header = page.getByRole("banner");
    const nut = header.getByRole("button", { name: "Giỏ · 12 sản phẩm" });
    await expect(nut).toBeVisible();
    await expect(nut).toContainText("12");
    expect(await nut.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe("rgb(212, 168, 75)"); // --color-gold

    await khongChong(nut, header.getByRole("link", { name: "Đặc Sản Quê Nhà" }));
    await khongChong(nut, header.getByRole("link", { name: /Tài khoản|Đăng nhập/ }));
    // Nút nằm trọn trong khung nhìn, header không tràn ngang.
    const hop = (await nut.boundingBox())!;
    expect(hop.x + hop.width).toBeLessThanOrEqual(rong);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test.describe("điện thoại", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("tab Giỏ mờ khi trống, sáng vàng khi có hàng; số đếm nảy khi thêm, không nảy khi tải lại", async ({ page }) => {
    await page.goto(TRA);
    const tabGio = page.getByRole("navigation", { name: "Điều hướng" }).getByRole("link", { name: /Giỏ/ });
    const mau = () => tabGio.evaluate((e) => getComputedStyle(e).color);
    expect(await mau()).not.toBe("rgb(212, 168, 75)");

    await page.getByRole("button", { name: "Thêm vào giỏ" }).filter({ visible: true }).first().click();
    const huyHieu = tabGio.locator("span.absolute");
    await expect(huyHieu).toContainText("1");
    await expect(huyHieu).toHaveClass(/animate-nay/);
    await expect.poll(mau).toBe("rgb(212, 168, 75)");

    await page.reload();
    await expect(huyHieu).toBeVisible();
    await expect(huyHieu).not.toHaveClass(/animate-nay/);
    await expect.poll(mau).toBe("rgb(212, 168, 75)");
  });
});
