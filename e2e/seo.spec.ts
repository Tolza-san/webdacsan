import { expect, test } from "@playwright/test";
import { themSlugCuDacSan } from "./ho-tro/db";

/** Bước 9: chuyển hướng 301 slug cũ, sitemap, robots, JSON-LD, ảnh OG, favicon. */

test("slug cũ chuyển hướng 301 sang slug mới (giữ ?quy-cach=)", async ({ request }) => {
  await themSlugCuDacSan("tra-sen-cu-e2e", "tra-sen-tay-ho");
  // Ngoài production bảng chuyển hướng làm mới sau 5 giây.
  await expect
    .poll(async () => (await request.get("/dac-san/tra-sen-cu-e2e?quy-cach=x", { maxRedirects: 0 })).status(), { timeout: 15_000, intervals: [1_000] })
    .toBe(301);
  const res = await request.get("/dac-san/tra-sen-cu-e2e?quy-cach=x", { maxRedirects: 0 });
  expect(res.headers()["location"]).toMatch(/\/dac-san\/tra-sen-tay-ho\?quy-cach=x$/);
});

test("sitemap có món đang bán, không có món Ẩn; robots ngoài production chặn tất cả", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/dac-san/tra-sen-tay-ho");
  expect(sitemap).not.toContain("/dac-san/mac-khen-tay-bac");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/Disallow: \//);
});

test("trang Đặc sản có JSON-LD Product + BreadcrumbList, ảnh OG và favicon tải được", async ({ page, request }) => {
  await page.goto("/dac-san/tra-sen-tay-ho");
  const loai = await page.locator('script[type="application/ld+json"]').evaluateAll((els) =>
    els.flatMap((e) => {
      const d = JSON.parse(e.textContent ?? "{}");
      return (Array.isArray(d) ? d : [d]).map((x: { "@type": string }) => x["@type"]);
    }),
  );
  expect(loai).toEqual(expect.arrayContaining(["Product", "BreadcrumbList"]));
  const og = await page.locator('meta[property="og:image"]').first().getAttribute("content");
  expect(og).toBeTruthy();
  const anh = await request.get(new URL(og!).pathname);
  expect(anh.status()).toBe(200);
  // Món có ảnh thật (.webp) dùng chính ảnh đó; món chỉ có ảnh giữ chỗ SVG dùng ảnh PNG tự sinh.
  expect(anh.headers()["content-type"]).toMatch(/^image\/(png|webp|jpeg)/);
  expect((await request.get("/icon")).status()).toBe(200);
});
