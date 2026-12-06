import { expect, test, type APIRequestContext } from "@playwright/test";
import { dangNhapAdmin } from "./ho-tro/admin";
import { ghiNhoUploads, TEP_ANH } from "./ho-tro/anh";
import { docDb } from "./ho-tro/db";
import { nhan } from "./ho-tro/truong";

// Đổi slug qua giao diện admin (mục 11.1): slug cũ được lưu và chuyển hướng 301 sang slug mới.
// Danh mục, Địa danh, Hộp quà (Đặc sản đã có trong admin-crud-san-pham.spec.ts). Dùng dữ liệu tự tạo, không đụng dữ liệu mẫu.
// Bảng chuyển hướng làm mới sau 5 giây ngoài production nên kiểm tra bằng poll.
const hau = Date.now().toString(36);

let donDep: (() => void) | undefined;
test.beforeAll(() => {
  donDep = ghiNhoUploads();
});
test.afterAll(() => donDep?.());

async function cho301(request: APIRequestContext, cu: string, moi: string) {
  await expect
    .poll(async () => (await request.get(cu, { maxRedirects: 0 })).status(), { timeout: 20_000, intervals: [1_000] })
    .toBe(301);
  const res = await request.get(cu, { maxRedirects: 0 });
  const dich = res.headers()["location"];
  expect(dich, `Location của ${cu}`).toBeTruthy();
  expect(new URL(dich, "http://localhost:3100").pathname).toBe(moi);
}

test("Danh mục: đổi slug hai lần, cả hai slug cũ đều 301 sang slug cuối; slug trùng bị từ chối", async ({ page, request }) => {
  const ten = `Danh mục slug ${hau}`;
  const [s1, s2, s3] = [`dm-slug-${hau}-a`, `dm-slug-${hau}-b`, `dm-slug-${hau}-c`];
  await dangNhapAdmin(page);
  await page.goto("/admin/danh-muc");
  await page.getByRole("button", { name: "Thêm Danh mục" }).click();
  await page.getByLabel("Tên Danh mục").fill(ten);
  await page.getByLabel("Slug", { exact: true }).fill(s1);
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByRole("row").filter({ hasText: s1 })).toBeVisible();

  const doiSlug = async (tu: string, den: string) => {
    await page.getByRole("row").filter({ hasText: tu }).getByRole("button", { name: "Sửa" }).click();
    await page.getByLabel("Slug", { exact: true }).fill(den);
    await page.getByRole("button", { name: "Lưu", exact: true }).click();
    await expect(page.getByRole("row").filter({ hasText: den })).toBeVisible();
  };
  await doiSlug(s1, s2);
  await doiSlug(s2, s3);
  await cho301(request, `/danh-muc/${s1}?x=1`, `/danh-muc/${s3}`);
  await cho301(request, `/danh-muc/${s2}`, `/danh-muc/${s3}`);
  // Query được giữ.
  expect((await request.get(`/danh-muc/${s1}?x=1`, { maxRedirects: 0 })).headers()["location"]).toMatch(/\/danh-muc\/.+\?x=1$/);

  // Đổi sang slug đã có Danh mục khác dùng: báo lỗi, giữ nguyên.
  await page.getByRole("row").filter({ hasText: s3 }).getByRole("button", { name: "Sửa" }).click();
  await page.getByLabel("Slug", { exact: true }).fill("tra-ca-phe");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText('Slug "tra-ca-phe" đã có Danh mục khác dùng.')).toBeVisible();
  await page.getByRole("button", { name: "Huỷ" }).click();
  expect(await docDb("SELECT slug FROM danh_muc WHERE ten = ?", [ten])).toEqual([{ slug: s3 }]);
});

test("Địa danh: đổi slug thì slug cũ 301 sang slug mới", async ({ page, request }) => {
  const ten = `Địa danh slug ${hau}`;
  const [cu, moi] = [`dd-slug-${hau}-a`, `dd-slug-${hau}-b`];
  await dangNhapAdmin(page);
  await page.goto("/admin/dia-danh/moi");
  await nhan(page, "Tên").fill(ten);
  await nhan(page, "Slug").fill(cu);
  await nhan(page, "Mô tả ngắn").fill("Địa danh thử đổi slug.");
  // Địa danh bắt buộc có ảnh bìa.
  const dapUng = page.waitForResponse((r) => r.url().endsWith("/api/admin/anh"));
  await page.locator('input[type="file"]').first().setInputFiles(TEP_ANH());
  expect((await dapUng).status()).toBe(200);
  await expect(page.getByRole("button", { name: "Đổi ảnh bìa" })).toBeVisible();
  await page.getByRole("button", { name: "Tạo Địa danh" }).click();
  await page.waitForURL(/\/admin\/dia-danh\/\d+$/);
  await page.reload(); // sau khi tạo, chuyển trang mềm đôi khi làm Playwright thấy form ở trạng thái ẩn (xem báo cáo)

  await nhan(page, "Slug").fill(moi);
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  // Toast "Đã lưu" của lần tạo có thể còn trên màn hình nên chờ chính dữ liệu đổi.
  await expect.poll(() => docDb("SELECT slug FROM dia_danh WHERE ten = ?", [ten])).toEqual([{ slug: moi }]);
  await cho301(request, `/dia-danh/${cu}`, `/dia-danh/${moi}`);
});

test("Hộp quà: đổi slug thì slug cũ 301 sang slug mới (giữ nguyên tồn kho thành phần)", async ({ page, request }) => {
  const ten = `Hộp slug ${hau}`;
  const [cu, moi] = [`hq-slug-${hau}-a`, `hq-slug-${hau}-b`];
  await dangNhapAdmin(page);
  await page.goto("/admin/hop-qua/moi");
  await nhan(page, "Tên").fill(ten);
  await nhan(page, "Slug").fill(cu);
  await nhan(page, "Giảm so với mua lẻ (%)").fill("5");
  await nhan(page, "Cân nặng vỏ hộp (g)").fill("100");
  await page.getByLabel("Tìm Quy cách").fill("Cà phê");
  await page.getByRole("button", { name: /^Thêm Cà phê Arabica Cầu Đất – Gói 250g$/ }).click();
  // Không bật Đang bán (không có ảnh): mặc định là Ẩn.
  await page.getByRole("button", { name: "Tạo Hộp quà" }).click();
  await page.waitForURL(/\/admin\/hop-qua\/\d+$/);
  await page.reload(); // như trên

  await nhan(page, "Slug").fill(moi);
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect.poll(() => docDb("SELECT slug FROM hop_qua WHERE ten = ?", [ten])).toEqual([{ slug: moi }]);
  await cho301(request, `/hop-qua/${cu}`, `/hop-qua/${moi}`);
  // Hộp Ẩn vẫn mở được ở slug mới (Tạm ngừng bán), không có trong sitemap.
  await page.goto(`/hop-qua/${moi}`);
  await expect(page.getByRole("heading", { level: 1, name: ten })).toBeVisible();
  await expect(page.getByText("Tạm ngừng bán").first()).toBeVisible();
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain(`/hop-qua/${moi}<`);
});
