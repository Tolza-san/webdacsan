import { expect, test } from "@playwright/test";
import { dangNhapAdmin } from "./ho-tro/admin";
import { docCotCauHinh, docNhanDon } from "./ho-tro/db";

// Cài đặt (mục 10.1, 12): không bật được Nhận đơn khi thiếu một trường pháp lý bắt buộc.
// Thao tác qua form admin (để cache Cấu hình cửa hàng được làm mới đúng cách) và LUÔN khôi phục
// Mã số thuế + Nhận đơn ở khối finally, vì các spec khác cần cửa hàng đang nhận đơn.
test("Cài đặt: Mã số thuế trống thì không bật được Nhận đơn; điền lại thì bật được", async ({ page }) => {
  await dangNhapAdmin(page);
  await page.goto("/admin/cai-dat");
  const oMst = page.getByLabel("Mã số thuế");
  const congTac = page.getByRole("switch", { name: /nhận đơn/i });
  const nutLuu = page.getByRole("button", { name: "Lưu cấu hình cửa hàng" });
  await expect(oMst).toBeVisible();
  const mstGoc = await oMst.inputValue();
  expect(mstGoc).not.toBe("");

  try {
    // Bước 1: tắt Nhận đơn + xoá Mã số thuế → lưu được (tắt thì không bắt điều kiện pháp lý).
    await expect(async () => {
      await oMst.fill("");
      if (await congTac.isChecked()) await congTac.click();
      await expect(congTac).not.toBeChecked();
      await nutLuu.click();
      await expect(page.getByText("Đã lưu.")).toBeVisible({ timeout: 3_000 });
    }).toPass();
    expect(await docNhanDon()).toBe(false);
    expect(await docCotCauHinh("phap_ly_mst")).toBe("");

    // Bước 2: bật Nhận đơn khi Mã số thuế còn trống → bị chặn, báo lỗi ở ô Mã số thuế, DB giữ nguyên.
    await congTac.click();
    await expect(congTac).toBeChecked();
    await nutLuu.click();
    await expect(page.getByRole("alert").filter({ hasText: "Chưa bật được Nhận đơn" })).toBeVisible();
    await expect(page.getByText("Bắt buộc trước khi bật Nhận đơn.")).toBeVisible();
    expect(await docNhanDon()).toBe(false);

    // Bước 3: điền lại Mã số thuế → bật được.
    await oMst.fill(mstGoc);
    await nutLuu.click();
    await expect.poll(() => docNhanDon()).toBe(true); // toast "Đã lưu." của lần trước còn trên màn hình nên chờ DB
    expect(await docCotCauHinh("phap_ly_mst")).toBe(mstGoc);
  } finally {
    // Khôi phục chắc chắn (kể cả khi test lỗi giữa chừng) bằng form admin để làm mới cache.
    await page.goto("/admin/cai-dat");
    if ((await page.getByLabel("Mã số thuế").inputValue()) !== mstGoc || !(await docNhanDon())) {
      await page.getByLabel("Mã số thuế").fill(mstGoc);
      if (!(await congTac.isChecked())) await congTac.click();
      await nutLuu.click();
      await expect(page.getByText("Đã lưu.").first()).toBeVisible();
    }
  }
});
