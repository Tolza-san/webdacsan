import { devices, expect, test, type Page } from "@playwright/test";

// Tìm kiếm Đặc sản/Hộp quà và icon trên header. Không đếm số kết quả cố định vì các test khác có sửa dữ liệu.

const khung = (page: Page) => page.getByRole("banner");

test("máy tính: gõ không dấu ở ô tìm kiếm trên header, Enter ra kết quả và mở được sản phẩm", async ({ page }) => {
  await page.goto("/hop-qua");
  await khung(page).getByRole("combobox", { name: "Từ khoá" }).fill("banh pia");
  await khung(page).getByRole("combobox", { name: "Từ khoá" }).press("Enter");

  await expect(page).toHaveURL(/\/tim-kiem\?q=banh\+pia$/);
  await expect(page.getByRole("heading", { level: 1, name: "Tìm kiếm" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("kết quả cho “banh pia”");
  // Ô trên trang giữ từ khoá vừa tìm.
  await expect(page.getByRole("main").getByRole("combobox", { name: "Từ khoá" })).toHaveValue("banh pia");
  // Trang kết quả không cho lập chỉ mục.
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

  const dacSan = page.getByRole("region", { name: /^Đặc sản/ });
  await dacSan.getByRole("link", { name: /Bánh pía Sóc Trăng/ }).click();
  await expect(page).toHaveURL(/\/dac-san\/banh-pia-soc-trang/);
});

test("tìm theo vùng có dấu: ra Đặc sản của vùng, không ra Hộp quà/Đặc sản bị Ẩn", async ({ page }) => {
  await page.goto("/tim-kiem?q=Đà+Lạt");
  await expect(page.getByRole("region", { name: /^Đặc sản/ }).getByRole("link", { name: /Dâu tây sấy dẻo Đà Lạt/ })).toBeVisible();
  // "Hộp quà Đà Lạt" trong dữ liệu mẫu đang Ẩn.
  await expect(page.getByRole("link", { name: /Hộp quà Đà Lạt/ })).toHaveCount(0);

  await page.goto("/tim-kiem?q=mac+khen"); // Mắc khén Tây Bắc đang Ẩn
  await expect(page.getByRole("status")).toHaveText("Không tìm thấy sản phẩm nào cho “mac khen”.");
  await expect(page.getByRole("link", { name: "mọi hộp quà" })).toBeVisible();
});

test("vào /tim-kiem không có từ khoá thì ô nhập được focus sẵn, có gợi ý", async ({ page }) => {
  await page.goto("/tim-kiem");
  await expect(page.getByRole("main").getByRole("combobox", { name: "Từ khoá" })).toBeFocused();
  await expect(page.getByText("Gõ tên đặc sản, hộp quà")).toBeVisible();
  // Vùng báo số kết quả có sẵn (để lần tìm sau được đọc lên) nhưng chưa nói gì.
  await expect(page.getByRole("status")).toHaveText("");
});

test("a11y: số kết quả được báo qua vùng thông báo có sẵn từ trước, mỗi lần tìm đều cập nhật", async ({ page }) => {
  await page.goto("/tim-kiem");
  const vung = page.getByRole("status");
  await expect(vung).toHaveAttribute("aria-atomic", "true");
  // Đánh dấu phần tử để chắc nó không bị thay bằng phần tử mới (vùng live mới chèn thì không được đọc).
  await vung.evaluate((e) => e.setAttribute("data-cu", "1"));

  const o = page.getByRole("main").getByRole("combobox", { name: "Từ khoá" });
  await o.fill("banh pia");
  await o.press("Enter");
  await expect(vung).toContainText("kết quả cho “banh pia”");
  await o.fill("mac khen");
  await o.press("Enter");
  await expect(vung).toHaveText("Không tìm thấy sản phẩm nào cho “mac khen”.");
  await expect(vung).toHaveAttribute("data-cu", "1");
});

test("a11y: hai ô tìm kiếm (header và trang) là hai landmark search khác tên", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/tim-kiem?q=tra");
  await expect(page.getByRole("search")).toHaveCount(2);
  await expect(khung(page).getByRole("search", { name: "Tìm sản phẩm" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("search", { name: "Tìm kiếm trên trang này" })).toBeVisible();
});

test("a11y: đang gõ tiếp ở ô trên trang khi kết quả lần trước tới thì chữ không bị ghi đè", async ({ page }) => {
  await page.goto("/tim-kiem?q=banh");
  const o = page.getByRole("main").getByRole("combobox", { name: "Từ khoá" });
  await expect(o).toHaveValue("banh");
  // Làm chậm kết quả của lần tìm "tra" để chắc khách gõ tiếp xong trước khi nó tới.
  await page.route(/\/tim-kiem\?q=tra(&|$)/, async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await o.fill("tra");
  await o.press("Enter");
  await o.pressSequentially(" sen");
  await expect(page).toHaveURL(/\/tim-kiem\?q=tra$/);
  await expect(page.getByRole("status")).toContainText("cho “tra”");
  await expect(o).toHaveValue("tra sen");

  // Ô không được focus (tìm từ header) thì ô trên trang theo từ khoá mới.
  await page.setViewportSize({ width: 1280, height: 800 });
  const oHeader = khung(page).getByRole("combobox", { name: "Từ khoá" });
  await oHeader.fill("hue");
  await oHeader.press("Enter");
  await expect(page).toHaveURL(/\/tim-kiem\?q=hue$/);
  await expect(o).toHaveValue("hue");
});

for (const rong of [768, 1024, 1280]) {
  test(`header ${rong}px: tên cửa hàng bên trái, ô tìm kiếm giãn giữa, có icon, không đè nhau`, async ({ page }) => {
    await page.setViewportSize({ width: rong, height: 800 });
    await page.goto("/");
    const header = khung(page);
    const ten = (await header.getByRole("link", { name: "Đặc Sản Quê Nhà" }).boundingBox())!;
    const trai = (await header.getByRole("navigation", { name: "Danh mục chính" }).boundingBox())!;
    const timKiem = header.getByRole("search");
    await expect(timKiem).toBeVisible();
    const giua = (await timKiem.boundingBox())!;
    const traCuu = (await header.getByRole("link", { name: "Tra cứu đơn" }).boundingBox())!;

    expect(ten.x + ten.width).toBeLessThan(trai.x);
    expect(trai.x + trai.width).toBeLessThan(giua.x);
    expect(giua.x + giua.width).toBeLessThan(traCuu.x);
    expect(giua.width).toBeGreaterThanOrEqual(160);
    await expect(header.getByRole("button", { name: /^Giỏ · \d+ sản phẩm$/ }).locator("svg")).toBeVisible();
    await expect(header.getByRole("link", { name: "Tra cứu đơn" }).locator("svg")).toBeVisible();
  });
}

test("máy tính: dải hộp quà ở trang chủ có nút › kéo sang, tới cuối thì chỉ còn nút ‹", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const dai = page.getByRole("region", { name: "Hộp quà" });
  const truoc = dai.getByRole("button", { name: "Hộp quà trước" });
  const sau = dai.getByRole("button", { name: "Hộp quà sau" });
  await expect(truoc).toBeDisabled();
  await expect(sau).toBeEnabled();
  await sau.click();
  await expect(truoc).toBeEnabled();
  // Bấm tiếp tới khi hết chỗ kéo (số hộp quà tuỳ dữ liệu).
  await expect(async () => {
    if (await sau.isEnabled()) await sau.click({ timeout: 1000 });
    await expect(sau).toBeDisabled({ timeout: 1000 });
  }).toPass();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test.describe("điện thoại", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("bấm kính lúp trên header mở trang Tìm kiếm, gõ rồi tìm", async ({ page }) => {
    await page.goto("/");
    await khung(page).getByRole("link", { name: "Tìm kiếm" }).click();
    await expect(page).toHaveURL(/\/tim-kiem$/);
    const o = page.getByRole("main").getByRole("combobox", { name: "Từ khoá" });
    await expect(o).toBeFocused();
    await o.fill("tra");
    await o.press("Enter");
    await expect(page).toHaveURL(/\?q=tra$/);
    await expect(page.getByRole("region", { name: /^Đặc sản/ }).getByRole("link", { name: /Trà nõn tôm Tân Cương/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test("gợi ý khi gõ: ↓ rồi Enter mở thẳng món; Esc đóng; bấm chuột vào gợi ý cũng mở", async ({ page }) => {
  await page.goto("/hop-qua");
  const o = khung(page).getByRole("combobox", { name: "Từ khoá" });
  const ds = khung(page).getByRole("listbox", { name: "Gợi ý" });
  await o.fill("pia");
  await expect(ds.getByRole("option", { name: /Bánh pía Sóc Trăng/ })).toBeVisible();
  await expect(o).toHaveAttribute("aria-expanded", "true");

  await o.press("Escape");
  await expect(ds).toBeHidden();
  await expect(o).toHaveAttribute("aria-expanded", "false");
  await expect(o).toHaveValue("pia"); // Esc chỉ đóng gợi ý, giữ từ khoá

  await o.press("ArrowDown");
  const dau = ds.getByRole("option").first();
  await expect(dau).toHaveAttribute("aria-selected", "true");
  await expect(o).toHaveAttribute("aria-activedescendant", (await dau.getAttribute("id"))!);
  await o.press("Enter");
  await expect(page).toHaveURL(/\/dac-san\/banh-pia-soc-trang/);

  // Gõ không dấu theo vùng, chọn bằng chuột.
  await o.fill("tan cuong");
  await ds.getByRole("option", { name: /Trà nõn tôm Tân Cương/ }).click();
  await expect(page).toHaveURL(/\/dac-san\/tra-tan-cuong-thai-nguyen/);

  // Không chọn gợi ý thì Enter vẫn sang trang kết quả.
  await o.fill("mắm");
  await expect(ds).toBeVisible();
  await o.press("Enter");
  await expect(page).toHaveURL(/\/tim-kiem\?q=/);
});

test("gợi ý không có món/hộp bị Ẩn; không khớp gì thì không mở danh sách", async ({ page }) => {
  await page.goto("/");
  const o = khung(page).getByRole("combobox", { name: "Từ khoá" });
  await o.fill("mac khen"); // Mắc khén Tây Bắc đang Ẩn
  await page.waitForTimeout(300);
  await expect(khung(page).getByRole("listbox")).toBeHidden();
  await o.fill("da lat");
  await expect(khung(page).getByRole("option", { name: /Dâu tây sấy dẻo/ })).toBeVisible();
  await expect(khung(page).getByRole("option", { name: /Hộp quà Đà Lạt/ })).toHaveCount(0);
});

test("chữ gõ ngay khi trang Tìm kiếm vừa hiện (chưa chạy xong JS) không bị xoá", async ({ page }) => {
  // Làm chậm JS để chắc chắn gõ xong trước khi React khởi tạo trang.
  await page.route("**/_next/static/chunks/**", async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await page.goto("/tim-kiem", { waitUntil: "domcontentloaded" });
  const o = page.getByRole("main").getByRole("combobox", { name: "Từ khoá" });
  await o.pressSequentially("hue", { delay: 30 });
  await page.waitForLoadState("networkidle");
  await expect(o).toHaveValue("hue");
  await o.press("Enter");
  await expect(page).toHaveURL(/\?q=hue$/);
});
