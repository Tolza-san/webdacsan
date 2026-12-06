import { expect, test, type Page } from "@playwright/test";
import { datGio, NGUOI_NHAN, TINH, XA } from "./ho-tro/dat-don";
import { demDon } from "./ho-tro/db";

// Truy cập bằng bàn phím (WCAG 2.1.1, 2.4.1, 2.4.3, 3.3.1, 3.3.2): chỉ dùng phím Tab/Enter/Space, không chuột.
const GIO = [{ dacSan: "me-xung-hue", quyCach: "hop-250g", soLuong: 1 }];

const dangFocus = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement | null;
    return e ? { tag: e.tagName, id: e.id, text: (e.innerText || e.getAttribute("aria-label") || "").trim().slice(0, 60) } : null;
  });

test("Link 'Bỏ qua tới nội dung': là phần tử Tab đầu tiên, hiện khi focus, Enter đưa focus vào <main>", async ({ page }) => {
  for (const duongDan of ["/", "/hop-qua", "/gio-hang"]) {
    await page.goto(duongDan);
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Bỏ qua tới nội dung" });
    await expect(skip, duongDan).toBeFocused();
    // Hiện ra trong khung nhìn khi được focus (không còn sr-only).
    await expect(skip).toBeInViewport({ ratio: 1 });
    const hop = (await skip.boundingBox())!;
    expect(hop.width).toBeGreaterThan(40);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#noi-dung$/);
    expect((await dangFocus(page))?.id).toBe("noi-dung");
    // Tab tiếp theo vào phần tử đầu tiên TRONG nội dung, không quay lại header.
    await page.keyboard.press("Tab");
    const tiep = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement;
      return { trongMain: !!e.closest("main"), trongHeader: !!e.closest("header") };
    });
    expect(tiep, duongDan).toEqual({ trongMain: true, trongHeader: false });
  }
});

test("Thanh toán bằng bàn phím: đổi bước đưa focus vào nút tiêu đề bước mới; Đặt hàng khi chưa tick báo lỗi và focus ô tick đầu tiên", async ({ page }) => {
  await datGio(page, GIO);
  await page.goto("/thanh-toan");
  const donTruoc = await demDon();

  const focusNut = async (ten: RegExp | string) => {
    const nut = page.getByRole("button", { name: ten });
    await nut.focus();
    await page.keyboard.press("Enter");
  };

  // Bước 1 → 2 (Enter trên nút Tiếp tục).
  await expect(page.getByLabel("Họ tên")).toBeVisible();
  await expect(async () => {
    await page.getByLabel("Họ tên").fill(NGUOI_NHAN.hoTen);
    await page.getByLabel("Số điện thoại").fill(NGUOI_NHAN.sdt);
    await page.getByLabel("Email (nhận xác nhận đơn)").fill(NGUOI_NHAN.email);
    await focusNut("Tiếp tục");
    await expect(page.getByLabel("Tỉnh/Thành")).toBeVisible({ timeout: 2_000 });
  }).toPass();
  const nutBuoc = (k: number) => page.getByRole("button", { name: new RegExp(`^${k}\. `) });
  await expect(nutBuoc(2)).toBeFocused();
  await expect(nutBuoc(2)).toHaveAttribute("aria-expanded", "true");
  await expect(page).toHaveTitle(/^Địa chỉ giao · /);

  // Điền địa chỉ bằng bàn phím rồi Tiếp tục → bước 3.
  await page.getByLabel("Tỉnh/Thành").selectOption({ label: TINH.ten });
  await expect(page.locator("datalist option").first()).toBeAttached();
  await page.getByLabel("Phường/Xã").fill(XA.ten);
  await page.getByLabel("Số nhà, tên đường").fill("12 Đường Kiểm Thử");
  await expect(page.getByText("Chọn tỉnh để tính").filter({ visible: true })).toHaveCount(0);
  await focusNut("Tiếp tục");
  await expect(nutBuoc(3)).toBeFocused();
  await expect(page).toHaveTitle(/^Thanh toán · /);

  await focusNut("Xem lại đơn");
  await expect(nutBuoc(4)).toBeFocused();
  await expect(nutBuoc(4)).toHaveAttribute("aria-expanded", "true");
  await expect(page).toHaveTitle(/^Xem lại & đặt hàng · /);

  // Chưa tick: nút aria-disabled nhưng vẫn focus được; Enter báo lỗi, focus nhảy tới ô tick đầu tiên.
  const dat = page.getByRole("button", { name: /^Đặt hàng/ });
  await expect(dat).toHaveAttribute("aria-disabled", "true");
  await dat.focus();
  await expect(dat).toBeFocused();
  await page.keyboard.press("Enter");
  const tick1 = page.getByRole("checkbox", { name: /Tôi đồng ý với\s+Điều khoản giao dịch chung/ });
  const tick2 = page.getByRole("checkbox", { name: /Tôi đồng ý cho Cửa hàng xử lý dữ liệu cá nhân/ });
  await expect(page.getByText("Vui lòng đồng ý Điều khoản giao dịch chung và Chính sách đổi trả.")).toBeVisible();
  await expect(page.getByText("Vui lòng đồng ý cho Cửa hàng xử lý dữ liệu cá nhân để giao đơn.")).toBeVisible();
  await expect(tick1).toBeFocused();
  await expect(tick1).toHaveAttribute("aria-invalid", "true");
  await expect(tick2).toHaveAttribute("aria-invalid", "true");
  expect(await demDon()).toBe(donTruoc);

  // Space tick ô đầu → lỗi của ô đó biến mất, focus ở yên; Enter lại trên nút → focus ô thứ hai.
  await page.keyboard.press("Space");
  await expect(tick1).toBeChecked();
  await expect(tick1).not.toHaveAttribute("aria-invalid", "true");
  await expect(tick1).toBeFocused();
  await dat.focus();
  await page.keyboard.press("Enter");
  await expect(tick2).toBeFocused();
  expect(await demDon()).toBe(donTruoc);

  // Tick ô thứ hai bằng Space, Tab tới nút rồi Enter: đặt được đơn.
  await page.keyboard.press("Space");
  await expect(tick2).toBeChecked();
  await expect(dat).toHaveAttribute("aria-disabled", "false");
  await dat.focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/don-hang\/[^/]+$/);
  expect(await demDon()).toBe(donTruoc + 1);
});
