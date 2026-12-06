import { expect, test, type Page } from "@playwright/test";
import { dangNhapAdmin } from "./ho-tro/admin";
import { coFileUpload, ghiNhoUploads, TEP_ANH } from "./ho-tro/anh";
import { docDb, nhatKyTonKhoCuaQuyCach, tonKho } from "./ho-tro/db";
import { nhan } from "./ho-tro/truong";

// Quản trị qua giao diện (mục 12): Danh mục, Địa danh, Đặc sản (kèm Quy cách + tải ảnh), Hộp quà.
// Các test chạy tuần tự và dùng chung dữ liệu tạo ở đầu; tên có hậu tố riêng nên không đụng dữ liệu mẫu.
test.describe.configure({ mode: "serial" });

const HAU_TO = Date.now().toString(36);
const TEN_DANH_MUC = `Danh mục thử ${HAU_TO}`;
const TEN_DANH_MUC_MOI = `Danh mục thử đổi ${HAU_TO}`;
const TEN_DIA_DANH = `Địa danh thử ${HAU_TO}`;
const TEN_DAC_SAN = `Đặc sản thử ${HAU_TO}`;
const TEN_HOP = `Hộp quà thử ${HAU_TO}`;

let slugDanhMuc = "";
let slugDiaDanh = "";
let slugDacSan = "";
let slugHop = "";
let urlAnhDaTai = "";
let donDep: (() => void) | undefined;

test.beforeAll(() => {
  donDep = ghiNhoUploads();
});
test.afterAll(() => donDep?.());


async function taiAnhLen(page: Page, nut: RegExp | string) {
  const dapUng = page.waitForResponse((r) => r.url().endsWith("/api/admin/anh") && r.request().method() === "POST");
  await page.locator('input[type="file"]').first().setInputFiles(TEP_ANH());
  const res = await dapUng;
  expect(res.status(), `Tải ảnh (${nut}) phải thành công`).toBe(200);
  const { url } = (await res.json()) as { url: string };
  expect(url).toMatch(/^\/uploads\/[0-9a-f-]+\.(webp|jpg)$/);
  expect(coFileUpload(url)).toBe(true);
  urlAnhDaTai = url;
  return url;
}

/** Chờ trang cửa hàng phản ánh thay đổi (dữ liệu danh mục hàng có cache, làm mới sau khi admin lưu). */
async function choTrang(page: Page, duongDan: string, dieuKien: (page: Page) => Promise<void>) {
  await expect(async () => {
    await page.goto(duongDan);
    await dieuKien(page);
  }).toPass({ timeout: 20_000 });
}

test("Danh mục: tạo, sửa tên (slug giữ nguyên) và slug mới tự sinh từ tên", async ({ page }) => {
  await dangNhapAdmin(page);
  await page.goto("/admin/danh-muc");
  await page.getByRole("button", { name: "Thêm Danh mục" }).click();
  const tenO = page.getByLabel("Tên Danh mục");
  await expect(async () => {
    await tenO.fill(TEN_DANH_MUC);
    await expect(nhan(page, "Slug")).not.toHaveValue("", { timeout: 1_000 });
  }).toPass();
  slugDanhMuc = await nhan(page, "Slug").inputValue();
  expect(slugDanhMuc).toMatch(/^danh-muc-thu-[a-z0-9]+$/);
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("Đã lưu Danh mục.")).toBeVisible();
  const dong = page.getByRole("row").filter({ hasText: TEN_DANH_MUC });
  await expect(dong).toContainText(slugDanhMuc);
  await expect(dong).toContainText("0"); // chưa có Đặc sản

  // Sửa tên.
  await dong.getByRole("button", { name: "Sửa" }).click();
  await page.getByLabel("Tên Danh mục").fill(TEN_DANH_MUC_MOI);
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByRole("row").filter({ hasText: TEN_DANH_MUC_MOI })).toContainText(slugDanhMuc);
  await expect(page.getByRole("row").filter({ hasText: TEN_DANH_MUC }).filter({ hasNotText: "đổi" })).toHaveCount(0);

  // Slug trùng với Danh mục sẵn có bị báo lỗi, không tạo thêm.
  await page.getByRole("button", { name: "Thêm Danh mục" }).click();
  await page.getByLabel("Tên Danh mục").fill("Trùng slug");
  await nhan(page, "Slug").fill(slugDanhMuc);
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText(/đã có Danh mục khác dùng/).first()).toBeVisible();
  await page.getByRole("button", { name: "Huỷ" }).click();
  const dem = await docDb("SELECT COUNT(*) AS n FROM danh_muc WHERE slug = ?", [slugDanhMuc]);
  expect(Number(dem[0].n)).toBe(1);
});

test("Địa danh: tạo kèm ảnh bìa tải lên, sửa mô tả", async ({ page }) => {
  await dangNhapAdmin(page);
  await page.goto("/admin/dia-danh/moi");
  await nhan(page, "Tên").fill(TEN_DIA_DANH);
  slugDiaDanh = await nhan(page, "Slug").inputValue();
  expect(slugDiaDanh).toMatch(/^dia-danh-thu-[a-z0-9]+$/);
  await nhan(page, "Miền").selectOption("trung");
  await nhan(page, "Mô tả ngắn").fill("Mô tả ngắn của địa danh thử.");
  const url = await taiAnhLen(page, "ảnh bìa");
  await expect(page.getByRole("button", { name: "Đổi ảnh bìa" })).toBeVisible();
  await expect(page.getByAltText(`Ảnh bìa ${TEN_DIA_DANH}`)).toHaveAttribute("src", /uploads/);
  await page.getByLabel("Giới thiệu (Markdown)").fill("## Giới thiệu\n\nVùng đất **thử nghiệm**.");
  await page.getByRole("tab", { name: "Xem trước" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Giới thiệu" }).last()).toBeVisible();
  await page.getByRole("button", { name: "Tạo Địa danh" }).click();
  await page.waitForURL(/\/admin\/dia-danh\/\d+$/);
  await page.reload(); // form tạo cũ còn ẩn trong DOM sau khi chuyển trang (giống admin-doi-slug)

  const luu = await docDb("SELECT ten, mien, anh_bia FROM dia_danh WHERE slug = ?", [slugDiaDanh]);
  expect(luu[0]).toMatchObject({ ten: TEN_DIA_DANH, mien: "trung", anh_bia: url });

  // Sửa mô tả, lưu rồi tải lại trang thì giá trị còn.
  await nhan(page, "Mô tả ngắn").fill("Mô tả đã sửa.");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("Đã lưu Địa danh.")).toBeVisible();
  await page.reload();
  await expect(nhan(page, "Mô tả ngắn")).toHaveValue("Mô tả đã sửa.");
  await page.goto("/admin/dia-danh");
  await expect(page.getByRole("link", { name: TEN_DIA_DANH })).toBeVisible();
});

test("Đặc sản: tạo với 1 Quy cách + ảnh, tồn kho ban đầu ghi nhật ký nhap_hang, lên cửa hàng và sitemap", async ({ page }) => {
  await dangNhapAdmin(page);
  await page.goto("/admin/dac-san/moi");
  await nhan(page, "Tên").fill(TEN_DAC_SAN);
  slugDacSan = await nhan(page, "Slug").inputValue();
  expect(slugDacSan).toMatch(/^dac-san-thu-[a-z0-9]+$/);
  await nhan(page, "Địa danh").selectOption({ label: TEN_DIA_DANH });
  await nhan(page, "Danh mục").selectOption({ label: TEN_DANH_MUC_MOI });
  await nhan(page, "Câu chuyện").fill("Câu chuyện thử nghiệm về món đặc sản này.");
  await nhan(page, "Tên hàng hoá").fill(TEN_DAC_SAN);
  await nhan(page, "Thành phần").fill("Nguyên liệu thử");
  await nhan(page, "Đơn vị chịu trách nhiệm").fill("Cơ sở Thử");
  await nhan(page, "Địa chỉ đơn vị chịu trách nhiệm").fill("1 Đường Thử, Hà Nội");
  await nhan(page, "Hạn sử dụng").fill("12 tháng kể từ ngày sản xuất");
  await nhan(page, "Hướng dẫn sử dụng").fill("Dùng ngay");
  await nhan(page, "Hướng dẫn bảo quản").fill("Nơi khô ráo");

  // Chưa đủ điều kiện: Đang bán bị khoá, liệt kê phần còn thiếu.
  const nhomTrangThai = page.getByRole("radiogroup", { name: "Trạng thái", exact: true });
  await expect(nhomTrangThai.getByRole("radio", { name: "Đang bán" })).toBeDisabled();
  await expect(page.getByText("Còn thiếu để Đang bán")).toBeVisible();
  await expect(page.getByText("Ít nhất 1 ảnh", { exact: true })).toBeVisible();

  await taiAnhLen(page, "ảnh đặc sản");
  await page.getByRole("button", { name: "Thêm Quy cách" }).click();
  await page.getByLabel("Tên Quy cách 1").fill("Hũ 500g");
  await page.getByLabel("Khối lượng tịnh Hũ 500g").fill("500g");
  await page.getByLabel("Giá bán Hũ 500g").fill("120000");
  await page.getByLabel("Cân nặng (gram, cả bao bì) Hũ 500g").fill("650");
  await page.getByLabel("Tồn kho ban đầu Hũ 500g").fill("7");
  const slugQc = await page.getByLabel("Slug Quy cách Hũ 500g").inputValue();
  expect(slugQc).toBe("hu-500g");

  await expect(nhomTrangThai.getByRole("radio", { name: "Đang bán" })).toBeEnabled();
  await nhomTrangThai.getByRole("radio", { name: "Đang bán" }).click();
  await page.getByRole("button", { name: "Tạo Đặc sản" }).click();
  await page.waitForURL(/\/admin\/dac-san\/\d+$/);

  expect(await tonKho(slugDacSan, slugQc)).toBe(7);
  const nk = await nhatKyTonKhoCuaQuyCach(slugDacSan, slugQc);
  expect(nk).toHaveLength(1);
  expect(nk[0]).toMatchObject({ soCu: 0, soMoi: 7, lyDo: "nhap_hang" });

  // Danh sách admin: có dòng, Đang bán, giá từ 120.000đ, tồn kho 7.
  await page.goto("/admin/dac-san");
  const dong = page.getByRole("row").filter({ hasText: TEN_DAC_SAN });
  await expect(dong).toContainText("Đang bán");
  await expect(dong).toContainText("120.000đ");
  await expect(dong).toContainText(TEN_DANH_MUC_MOI);

  // Cửa hàng: trang Đặc sản, trang Danh mục, trang Địa danh và sitemap.
  await choTrang(page, `/dac-san/${slugDacSan}`, async (p) => {
    await expect(p.getByRole("heading", { level: 1, name: TEN_DAC_SAN })).toBeVisible({ timeout: 2_000 });
  });
  await expect(page.getByText("120.000đ").first()).toBeVisible();
  await choTrang(page, `/danh-muc/${slugDanhMuc}`, async (p) => {
    await expect(p.getByText(TEN_DAC_SAN).first()).toBeVisible({ timeout: 2_000 });
  });
  await choTrang(page, `/dia-danh/${slugDiaDanh}`, async (p) => {
    await expect(p.getByText(TEN_DAC_SAN).first()).toBeVisible({ timeout: 2_000 });
  });
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`/dac-san/${slugDacSan}`);
  expect(sitemap).toContain(`/danh-muc/${slugDanhMuc}`);
  expect(sitemap).toContain(`/dia-danh/${slugDiaDanh}`);
});

test("Đặc sản: sửa giá bán thì cửa hàng đổi giá; tồn kho của Quy cách đã có chỉ đổi ở trang Tồn kho", async ({ page }) => {
  await dangNhapAdmin(page);
  await page.goto("/admin/dac-san");
  await page.getByRole("link", { name: TEN_DAC_SAN }).click();
  await page.waitForURL(/\/admin\/dac-san\/\d+$/);
  const gia = page.getByLabel("Giá bán Hũ 500g");
  await expect(gia).toHaveValue("120000");
  await gia.fill("95000");
  // Quy cách đã có: không còn ô nhập tồn kho, chỉ có link Điều chỉnh.
  await expect(page.getByLabel("Tồn kho ban đầu Hũ 500g")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "7 · Điều chỉnh" })).toBeVisible();
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("Đã lưu Đặc sản.")).toBeVisible();
  expect(await tonKho(slugDacSan, "hu-500g")).toBe(7);
  expect(await nhatKyTonKhoCuaQuyCach(slugDacSan, "hu-500g")).toHaveLength(1); // sửa giá không ghi thêm nhật ký

  await choTrang(page, `/dac-san/${slugDacSan}`, async (p) => {
    await expect(p.getByText("95.000đ").first()).toBeVisible({ timeout: 2_000 });
  });
  await expect(page.getByText("120.000đ")).toHaveCount(0);
});

test("Đặc sản: đổi slug thì URL cũ chuyển hướng 301 sang URL mới (giữ ?quy-cach=)", async ({ page, request }) => {
  await dangNhapAdmin(page);
  await page.goto("/admin/dac-san");
  await page.getByRole("link", { name: TEN_DAC_SAN }).click();
  const slugCu = slugDacSan;
  const slugMoi = `${slugCu}-moi`;
  await nhan(page, "Slug").fill(slugMoi);
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("Đã lưu Đặc sản.")).toBeVisible();
  slugDacSan = slugMoi;

  const luu = await docDb("SELECT slug_cu FROM slug_cu WHERE loai = 'dac_san' AND slug_cu = ?", [slugCu]);
  expect(luu).toHaveLength(1);

  await expect
    .poll(async () => (await request.get(`/dac-san/${slugCu}?quy-cach=hu-500g`, { maxRedirects: 0 })).status(), { timeout: 20_000, intervals: [1_000] })
    .toBe(301);
  const res = await request.get(`/dac-san/${slugCu}?quy-cach=hu-500g`, { maxRedirects: 0 });
  expect(res.headers()["location"]).toMatch(new RegExp(`/dac-san/${slugMoi}\\?quy-cach=hu-500g$`));
  // Theo chuyển hướng thì tới đúng trang mới.
  await page.goto(`/dac-san/${slugCu}`);
  await expect(page).toHaveURL(new RegExp(`/dac-san/${slugMoi}$`));
  await expect(page.getByRole("heading", { level: 1, name: TEN_DAC_SAN })).toBeVisible();
  // Sitemap chỉ có slug mới.
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`/dac-san/${slugMoi}`);
  expect(sitemap).not.toContain(`/dac-san/${slugCu}<`);
});

test("Hộp quà: tạo từ Quy cách vừa tạo, giá tính trực tiếp, lên cửa hàng, sửa % giảm", async ({ page }) => {
  await dangNhapAdmin(page);
  await page.goto("/admin/hop-qua/moi");
  await nhan(page, "Tên").fill(TEN_HOP);
  slugHop = await nhan(page, "Slug").inputValue();
  expect(slugHop).toMatch(/^hop-qua-thu-[a-z0-9]+$/);
  await nhan(page, "Giảm so với mua lẻ (%)").fill("10");
  await nhan(page, "Cân nặng vỏ hộp (g)").fill("200");
  await nhan(page, "Mô tả").fill("Hộp quà thử nghiệm.");

  await page.getByLabel("Tìm Quy cách").fill(TEN_DAC_SAN);
  await page.getByRole("button", { name: `Thêm ${TEN_DAC_SAN} – Hũ 500g` }).click();
  await page.getByLabel(`Số lượng ${TEN_DAC_SAN} – Hũ 500g`).fill("2");
  // Giá mua lẻ 2 × 95.000 = 190.000đ; giảm 10% → 171.000đ; 7 hộp ÷ 2 = còn bán 3 hộp; cân nặng 2 × 650 + 200 = 1,5kg.
  const gia = page.locator("aside dl");
  await expect(gia).toContainText("190.000đ");
  await expect(gia).toContainText("171.000đ");
  await expect(gia.getByText("Số hộp còn bán").locator("xpath=following-sibling::dd[1]")).toHaveText("3");
  await expect(gia).toContainText("1,5kg");

  await taiAnhLen(page, "ảnh hộp quà");
  await page.getByRole("radiogroup", { name: "Trạng thái", exact: true }).getByRole("radio", { name: "Đang bán" }).click();
  await page.getByRole("button", { name: "Tạo Hộp quà" }).click();
  await page.waitForURL(/\/admin\/hop-qua\/\d+$/);

  await choTrang(page, `/hop-qua/${slugHop}`, async (p) => {
    await expect(p.getByRole("heading", { level: 1, name: TEN_HOP })).toBeVisible({ timeout: 2_000 });
  });
  await expect(page.getByText("171.000đ").first()).toBeVisible();
  expect(await (await page.request.get("/sitemap.xml")).text()).toContain(`/hop-qua/${slugHop}`);

  // Sửa % giảm: 20% → 152.000đ.
  await page.goto("/admin/hop-qua");
  await page.getByRole("link", { name: TEN_HOP }).click();
  await nhan(page, "Giảm so với mua lẻ (%)").fill("20");
  await expect(page.locator("aside dl")).toContainText("152.000đ");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("Đã lưu Hộp quà.")).toBeVisible();
  await choTrang(page, `/hop-qua/${slugHop}`, async (p) => {
    await expect(p.getByText("152.000đ").first()).toBeVisible({ timeout: 2_000 });
  });
});

test("Đặc sản: chuyển sang Ẩn thì biến mất khỏi cửa hàng và sitemap; Hộp quà chứa nó hết hàng", async ({ page }) => {
  await dangNhapAdmin(page);
  await page.goto("/admin/dac-san");
  await page.getByRole("link", { name: TEN_DAC_SAN }).click();
  await page.getByRole("radiogroup", { name: "Trạng thái", exact: true }).getByRole("radio", { name: "Ẩn" }).click();
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("Đã lưu Đặc sản.")).toBeVisible();

  // Mục 13: món Ẩn vẫn mở được, hiện "Tạm ngừng bán", không có nút mua, gắn noindex, bỏ khỏi sitemap.
  await choTrang(page, `/dac-san/${slugDacSan}`, async (p) => {
    await expect(p.getByText("Tạm ngừng bán").first()).toBeVisible({ timeout: 2_000 });
  });
  await expect(page.getByRole("heading", { level: 1, name: TEN_DAC_SAN })).toBeVisible();
  await expect(page.getByRole("button", { name: /thêm vào giỏ/i })).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain(`/dac-san/${slugDacSan}<`);
  // Danh mục chỉ có món Ẩn thì tự không hiện ra ngoài (trang không tìm thấy, không có trong sitemap).
  await page.goto(`/danh-muc/${slugDanhMuc}`);
  await expect(page.getByRole("heading", { level: 1, name: "Không tìm thấy trang" })).toBeVisible();
  expect(sitemap).not.toContain(`/danh-muc/${slugDanhMuc}<`);
  // Trang chủ không còn món.
  await page.goto("/");
  await expect(page.getByText(TEN_DAC_SAN)).toHaveCount(0);
  // Hộp quà chứa món Ẩn: thành phần Ẩn tính là tồn kho 0 nên hộp hết hàng (mục 4.1).
  await page.goto(`/hop-qua/${slugHop}`);
  await expect(page.getByRole("button", { name: "Hết hàng" })).toBeDisabled();

  // Admin vẫn thấy món Ẩn trong danh sách.
  await page.goto("/admin/dac-san");
  await expect(page.getByRole("row").filter({ hasText: TEN_DAC_SAN })).toContainText("Ẩn");
  void urlAnhDaTai;
});
