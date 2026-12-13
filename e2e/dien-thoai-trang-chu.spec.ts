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

test("nút ‹ › đủ tương phản trên ảnh (≥ 3:1); chấm vị trí không đổi bề ngang, tắt chuyển động khi được yêu cầu", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const dai = page.getByRole("region", { name: "Hộp quà" });
  const sau = dai.getByRole("button", { name: "Hộp quà sau" });
  // Màu mũi tên so với nền nút đã trộn lên nền thẻ phía sau.
  const tiLe = await sau.evaluate((nut) => {
    const cv = document.createElement("canvas").getContext("2d")!;
    const rgba = (c: string) => {
      cv.clearRect(0, 0, 1, 1);
      cv.fillStyle = c;
      cv.fillRect(0, 0, 1, 1);
      const d = cv.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    };
    const tron = (tren: number[], duoi: number[]) => tren.slice(0, 3).map((v, i) => v * tren[3] + duoi[i] * (1 - tren[3]));
    const r = nut.getBoundingClientRect();
    nut.style.visibility = "hidden";
    const sauNut = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)!;
    nut.style.visibility = "";
    let el: Element | null = sauNut;
    let nen = [255, 255, 255, 1];
    while (el) {
      const c = rgba(getComputedStyle(el).backgroundColor);
      if (c[3] > 0.5) { nen = c; break; }
      el = el.parentElement;
    }
    const nenNut = tron(rgba(getComputedStyle(nut).backgroundColor), nen);
    const icon = tron(rgba(getComputedStyle(nut).color), nenNut);
    const L = (c: number[]) => {
      const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
    };
    const [a, b] = [L(icon), L(nenNut)];
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
  expect(tiLe).toBeGreaterThanOrEqual(3);

  const cham = dai.locator("div[aria-hidden] > span");
  const rong = await cham.evaluateAll((els) => els.map((e) => (e as HTMLElement).offsetWidth));
  expect(new Set(rong).size).toBe(1);
  expect(await cham.first().evaluate((e) => getComputedStyle(e).transitionProperty)).toBe("none");
});

test("bàn phím: Enter trên nút › tới thẻ cuối thì focus sang nút ‹ (không rơi về đầu trang), và ngược lại", async ({ page }) => {
  await page.goto("/");
  const dai = page.getByRole("region", { name: "Hộp quà" });
  const soThe = await dai.getByRole("link").count();
  const truoc = dai.getByRole("button", { name: "Hộp quà trước" });
  const sau = dai.getByRole("button", { name: "Hộp quà sau" });
  await expect(sau).toBeEnabled(); // chờ trang chạy JS
  await sau.focus();
  for (let i = 1; i < soThe; i++) {
    await page.keyboard.press("Enter");
    await expect(dai.getByText(`Hộp quà ${i + 1} trên ${soThe}`)).toBeAttached();
  }
  await expect(sau).toBeDisabled();
  await expect(truoc).toBeFocused();
  for (let i = soThe - 1; i > 0; i--) await page.keyboard.press("Enter");
  await expect(truoc).toBeDisabled();
  await expect(sau).toBeFocused();
});
