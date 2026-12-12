import { devices, expect, test } from "@playwright/test";

// Dải Quà biếu ở trang chủ trên điện thoại: vuốt được, và có nút ‹ › cho người không vuốt được.
const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
test.use(pixel7);

test("nút ‹ › chuyển giữa các hộp quà, đến đầu/cuối thì ẩn nút tương ứng", async ({ page }) => {
  await page.goto("/");
  const dai = page.getByRole("region", { name: "Hộp quà" });
  const the = dai.getByRole("link");
  const soThe = await the.count();
  expect(soThe).toBeGreaterThan(1);

  const truoc = dai.getByRole("button", { name: "Hộp quà trước" });
  const sau = dai.getByRole("button", { name: "Hộp quà sau" });
  await expect(truoc).toBeDisabled();
  await expect(the.first()).toBeInViewport({ ratio: 0.9 });

  await sau.click();
  await expect(the.nth(1)).toBeInViewport({ ratio: 0.9 });
  await expect(truoc).toBeEnabled();
  await expect(dai.getByText(`Hộp quà 2 trên ${soThe}`)).toBeAttached();

  await truoc.click();
  await expect(the.first()).toBeInViewport({ ratio: 0.9 });

  // Bấm liên tiếp khi dải còn đang trượt vẫn đi tiếp từng thẻ (không dừng lại ở thẻ 2).
  // Bấm dồn trong cùng một lượt để không phụ thuộc máy chạy test nhanh hay chậm.
  await sau.evaluate((nut, lan) => {
    for (let i = 0; i < lan; i++) (nut as HTMLButtonElement).click();
  }, soThe - 1);
  await expect(the.last()).toBeInViewport({ ratio: 0.9 });
  await expect(sau).toBeDisabled();

  await truoc.click();
  await expect(the.nth(soThe - 2)).toBeInViewport({ ratio: 0.9 });

  // Bấm nút không mở hộp quà, và dải không làm trang tràn ngang.
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("vuốt ngang vẫn chuyển hộp quà và cập nhật nút", async ({ page, context }) => {
  await page.goto("/");
  const dai = page.getByRole("region", { name: "Hộp quà" });
  const hop = (await dai.getByRole("link").first().boundingBox())!;
  const cdp = await context.newCDPSession(page);
  const y = hop.y + 60;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 330, y }] });
  for (let i = 1; i <= 12; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 330 - (290 * i) / 12, y }] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

  await expect(dai.getByRole("link").nth(1)).toBeInViewport({ ratio: 0.9 });
  await expect(dai.getByRole("button", { name: "Hộp quà trước" })).toBeEnabled();
});
