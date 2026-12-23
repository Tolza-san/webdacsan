import { devices, expect, test, type Page } from "@playwright/test";
import { dangNhapAdmin } from "./ho-tro/admin";

// Hội thoại (ticket 20): khách nhắn cho Cửa hàng, Admin trả lời ở /admin/hoi-thoai.
// Dữ liệu mẫu bật nhắn tin; DB e2e dùng chung giữa các spec nên mỗi lần chạy dùng nội dung riêng.

const TEN = "Nhắn tin cho Cửa hàng";
const khungChat = (page: Page) => page.getByRole("dialog", { name: TEN });

test("khách nhắn, để lại SĐT; Admin thấy tin mới, trả lời; khách nhận được và thấy Đã xem", async ({ page, browser }) => {
  const rieng = Date.now().toString(36);
  const cauHoi = `Mè xửng Huế còn hàng không ạ? (${rieng})`;
  const traLoi = `Dạ còn ạ, hộp 250g (${rieng})`;

  // Khách: bấm bong bóng góc phải dưới, gửi tin bằng Enter.
  await page.goto("/");
  await page.getByRole("button", { name: TEN }).click();
  const khung = khungChat(page);
  await expect(khung).toBeVisible();
  await expect(khung.getByText("Cửa hàng trả lời trong giờ 8:00–20:00 hằng ngày")).toBeVisible();
  // Máy tính: khung nổi ở góc, không modal (trang phía sau vẫn dùng được).
  await expect(khung).not.toHaveAttribute("aria-modal");
  const o = khung.getByRole("textbox", { name: "Tin nhắn" });
  await expect(o).toBeFocused();
  await o.fill(cauHoi);
  await o.press("Enter");
  await expect(khung.getByText(cauHoi)).toBeVisible();
  await expect(o).toHaveValue("");

  // Liên hệ: sai định dạng thì báo lỗi; SĐT đúng thì lưu (chuẩn hoá).
  await khung.getByText("Để lại SĐT hoặc email để Cửa hàng liên hệ lại").click();
  const oLienHe = khung.getByLabel("SĐT hoặc email");
  await oLienHe.fill("abc");
  await khung.getByRole("button", { name: "Lưu" }).click();
  await expect(khung.getByRole("alert")).toHaveText("Nhập số điện thoại di động hoặc email hợp lệ.");
  await oLienHe.fill("0912 345 678");
  await khung.getByRole("button", { name: "Lưu" }).click();
  await expect(khung.getByText("Liên hệ đã để lại: 0912345678")).toBeVisible();

  // Tải lại trang: cookie giữ Hội thoại.
  await page.reload();
  await page.getByRole("button", { name: TEN }).click();
  await expect(khungChat(page).getByText(cauHoi)).toBeVisible();

  // Admin (trình duyệt khác): Hội thoại có tin chưa xem nằm trên cùng.
  const ctxAdmin = await browser.newContext();
  const admin = await ctxAdmin.newPage();
  try {
    await dangNhapAdmin(admin);
    // Tin đầu của Hội thoại: báo Telegram (dev chỉ lưu vào Hộp thư dev), không kèm nội dung tin.
    await admin.goto("/dev/hop-thu");
    // (báo lúc khách chưa để lại liên hệ nên tên hiển thị là "Khách #<số>").
    await expect(admin.getByText(/^💬 Tin nhắn mới · Khách #\d+$/).first()).toBeVisible();
    await expect(admin.getByText(cauHoi)).toHaveCount(0);
    await admin.goto("/admin/hoi-thoai");
    const hang = admin.getByRole("row").filter({ hasText: cauHoi });
    await expect(hang).toContainText("1 tin mới");
    await expect(hang).toContainText("0912345678");
    await expect(admin.getByRole("row").nth(1)).toContainText(cauHoi);
    await hang.getByRole("link").click();
    await expect(admin.getByRole("heading", { level: 1, name: "0912345678" })).toBeVisible();
    await admin.getByLabel("Trả lời").fill(traLoi);
    // Trang tự làm mới mỗi 4 giây: chữ đang gõ trong ô trả lời không mất.
    await admin.waitForTimeout(4_500);
    await expect(admin.getByLabel("Trả lời")).toHaveValue(traLoi);
    await admin.getByRole("button", { name: "Gửi trả lời" }).click();
    await expect(admin.getByRole("list", { name: "Tin nhắn" }).getByText(traLoi)).toBeVisible();
    await expect(admin.getByLabel("Trả lời")).toHaveValue("");

    // Danh sách: đã trả lời thì không còn tin mới.
    await admin.goto("/admin/hoi-thoai");
    await expect(admin.getByRole("row").filter({ hasText: traLoi })).not.toContainText("tin mới");
  } finally {
    await ctxAdmin.close();
  }

  // Khách: khung đang mở tự nhận trả lời (hỏi định kỳ 4 giây) và thấy Đã xem dưới tin của mình.
  const khungKhach = khungChat(page);
  await expect(khungKhach.getByRole("list", { name: "Tin nhắn" }).getByText(traLoi)).toBeVisible({ timeout: 10_000 });
  await expect(khungKhach.getByText(/· Đã xem/)).toBeVisible();
  // Trình đọc màn hình chỉ được báo tin mới của Cửa hàng.
  await expect(khungKhach.getByRole("status").filter({ hasText: "Cửa hàng:" })).toHaveText(`Cửa hàng: ${traLoi}`);
});

test("tin trống không gửi được; tin dài quá 1.000 ký tự bị máy chủ từ chối", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: TEN }).click();
  const khung = khungChat(page);
  await expect(khung.getByRole("button", { name: "Gửi" })).toBeDisabled();
  await khung.getByRole("textbox", { name: "Tin nhắn" }).fill("   ");
  await expect(khung.getByRole("button", { name: "Gửi" })).toBeDisabled();

  const res = await page.request.post("/api/hoi-thoai", { data: { loai: "tin", noiDung: "a".repeat(1_001) } });
  expect(res.status()).toBe(400);
  expect(await res.json()).toMatchObject({ ok: false, loi: "Tin nhắn tối đa 1.000 ký tự." });
});

test("gửi chéo trang (Origin khác) bị chặn", async ({ request }) => {
  const res = await request.post("/api/hoi-thoai", { data: { loai: "tin", noiDung: "x" }, headers: { Origin: "https://ke-gian.example" } });
  expect(res.status()).toBe(403);
});

test.describe("điện thoại", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("icon trên header mở khung toàn màn hình; Esc đóng và trả tiêu điểm về icon; đáy màn hình không thêm nút", async ({ page }) => {
    await page.goto("/");
    const banner = page.getByRole("banner").filter({ visible: true });
    const icon = banner.getByRole("button", { name: TEN });
    await expect(icon).toBeVisible();
    // Không có bong bóng nổi trên điện thoại.
    await expect(page.getByRole("button", { name: TEN }).filter({ visible: true })).toHaveCount(1);

    await icon.click();
    const khung = khungChat(page);
    await expect(khung).toBeVisible();
    const hop = await khung.boundingBox();
    const vp = page.viewportSize()!;
    expect(hop).toMatchObject({ x: 0, y: 0, width: vp.width, height: vp.height });
    // Phủ kín màn hình nên là modal: nền (header, thanh tab) inert, Tab không lọt ra sau.
    await expect(khung).toHaveAttribute("aria-modal", "true");
    // Thanh tab có thể tạm có hai bản (fallback của Suspense và bản thật): bản nào cũng phải inert.
    const tab = await page.locator('nav[aria-label="Điều hướng"]').evaluateAll((ds) => ds.map((e) => e.closest("[inert]") !== null));
    expect(tab.length).toBeGreaterThan(0);
    expect(tab.every(Boolean)).toBe(true);

    // Esc đóng khung, trả tiêu điểm về icon, nền dùng lại được; chữ đang gõ dở vẫn còn khi mở lại.
    await khung.getByRole("textbox", { name: "Tin nhắn" }).fill("đang gõ dở");
    await page.keyboard.press("Escape");
    await expect(khung).toBeHidden();
    await expect(icon).toBeFocused();
    expect(await page.locator("[inert]").count()).toBe(0);
    await icon.click();
    await expect(khung.getByRole("textbox", { name: "Tin nhắn" })).toHaveValue("đang gõ dở");
  });
});

test("tắt nhắn tin trong Cài đặt: khách không thấy nút, API từ chối; bật lại thì có", async ({ page }) => {
  await dangNhapAdmin(page);
  const congTac = page.getByRole("switch", { name: /nhắn tin/i });
  const nutLuu = page.getByRole("button", { name: "Lưu cấu hình cửa hàng" });
  const datCongTac = async (bat: boolean) => {
    await page.goto("/admin/cai-dat");
    await expect(async () => {
      if ((await congTac.isChecked()) !== bat) await congTac.click();
      await expect(congTac).toBeChecked({ checked: bat });
      await nutLuu.click();
      await expect(page.getByText("Đã lưu.")).toBeVisible({ timeout: 3_000 });
    }).toPass();
  };

  try {
    await datCongTac(false);
    await page.goto("/admin/hoi-thoai");
    await expect(page.getByText("Đang tắt nhắn tin")).toBeVisible();
    await page.goto("/");
    await expect(page.locator("main")).toBeVisible();
    await expect(page.getByRole("button", { name: TEN })).toHaveCount(0);
    const res = await page.request.post("/api/hoi-thoai", { data: { loai: "tin", noiDung: "x" } });
    expect(res.status()).toBe(403);
    expect(await (await page.request.get("/api/hoi-thoai")).json()).toEqual({ bat: false });
  } finally {
    await datCongTac(true);
  }
  await page.goto("/");
  await expect(page.getByRole("button", { name: TEN })).toBeVisible();
});
