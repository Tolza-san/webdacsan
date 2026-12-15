import { devices, expect, test, type Locator, type Page } from "@playwright/test";

// Dải trượt Hộp quà: bấm ‹ › thì dải lướt bằng hoạt cảnh của chính trang (không phụ thuộc cài đặt cuộn
// mượt của trình duyệt): đi một chiều, chậm dần, dừng đúng điểm dừng của thẻ (không giật bám thẻ ở cuối).
// Chế độ giảm chuyển động thì nhảy thẳng.

type Vet = { t: number; x: number }[];

/** Bấm nút rồi ghi scrollLeft của dải đang hiện mỗi khung hình trong `ms` mili giây. */
async function bamVaGhi(page: Page, nut: Locator, ms = 1100): Promise<{ vet: Vet; diemDung: number[]; toiDa: number }> {
  await page.evaluate((ms) => {
    const el = [...document.querySelectorAll("[aria-roledescription='dải trượt'] > div:first-child")].find((e) => e.getClientRects().length > 0)!;
    const w = window as unknown as { __vet: Vet };
    w.__vet = [];
    const dau = performance.now();
    const f = () => {
      w.__vet.push({ t: performance.now() - dau, x: el.scrollLeft });
      if (performance.now() - dau < ms) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }, ms);
  await nut.click();
  await page.waitForTimeout(ms + 150);
  return page.evaluate(() => {
    const el = [...document.querySelectorAll("[aria-roledescription='dải trượt'] > div:first-child")].find((e) => e.getClientRects().length > 0) as HTMLElement;
    const the = [...el.children] as HTMLElement[];
    const dau = the[0].offsetLeft;
    // Điểm dừng: mép trái thẻ (snap-start, máy tính) và giữa thẻ (snap-center, điện thoại), cộng hai đầu dải.
    const diemDung = the.flatMap((c) => [c.offsetLeft - dau, c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2]);
    return { vet: (window as unknown as { __vet: Vet }).__vet, diemDung, toiDa: el.scrollWidth - el.clientWidth };
  });
}

function kiemLuot(vet: Vet, diemDung: number[], toiDa: number) {
  const doi = vet.filter((v, i) => i === 0 || Math.abs(v.x - vet[i - 1].x) > 0.5);
  const soKhung = doi.length - 1;
  const thoiGian = doi.at(-1)!.t - doi[0].t;
  // Lướt qua nhiều khung hình trong 350–800ms (không nhảy một phát, không lê thê).
  expect(soKhung, "số khung hình có di chuyển").toBeGreaterThanOrEqual(12);
  expect(thoiGian).toBeGreaterThanOrEqual(350);
  expect(thoiGian).toBeLessThanOrEqual(800);
  // Một chiều, không lùi lại.
  for (let i = 1; i < doi.length; i++) expect(doi[i].x).toBeGreaterThanOrEqual(doi[i - 1].x - 0.5);
  // Chậm dần: nửa sau đi ít hơn nửa đầu.
  const giua = doi.find((v) => v.t - doi[0].t >= thoiGian / 2)!;
  expect(doi.at(-1)!.x - giua.x).toBeLessThan(giua.x - doi[0].x);
  // Dừng đúng điểm dừng của thẻ hoặc cuối dải.
  const cuoi = doi.at(-1)!.x;
  expect(Math.min(...[...diemDung, toiDa].map((d) => Math.abs(d - cuoi)))).toBeLessThanOrEqual(1);
}

test("máy tính: bấm › dải Hộp quà lướt mượt, dừng đúng mép thẻ", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  const sau = page.getByRole("button", { name: "Hộp quà sau" }).filter({ visible: true });
  await expect(sau).toBeEnabled();
  const { vet, diemDung, toiDa } = await bamVaGhi(page, sau);
  kiemLuot(vet, diemDung, toiDa);
});

test.describe("điện thoại", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("bấm › dải Hộp quà lướt mượt, dừng giữa thẻ sau", async ({ page }) => {
    await page.goto("/");
    const sau = page.getByRole("button", { name: "Hộp quà sau" }).filter({ visible: true });
    await expect(sau).toBeEnabled();
    const { vet, diemDung, toiDa } = await bamVaGhi(page, sau);
    kiemLuot(vet, diemDung, toiDa);
  });

  test("giảm chuyển động (như máy Windows tắt Animation effects): vẫn lướt nhưng ngắn, không nhảy cục", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const sau = page.getByRole("button", { name: "Hộp quà sau" }).filter({ visible: true });
    await expect(sau).toBeEnabled();
    const { vet, diemDung, toiDa } = await bamVaGhi(page, sau, 600);
    const doi = vet.filter((v, i) => i === 0 || Math.abs(v.x - vet[i - 1].x) > 0.5);
    const thoiGian = doi.at(-1)!.t - doi[0].t;
    expect(doi.length - 1, "số khung hình có di chuyển").toBeGreaterThanOrEqual(5);
    expect(thoiGian).toBeLessThanOrEqual(320);
    for (let i = 1; i < doi.length; i++) expect(doi[i].x).toBeGreaterThanOrEqual(doi[i - 1].x - 0.5);
    const cuoi = doi.at(-1)!.x;
    expect(Math.min(...[...diemDung, toiDa].map((d) => Math.abs(d - cuoi)))).toBeLessThanOrEqual(1);
  });
});
