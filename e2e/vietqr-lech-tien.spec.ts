import { expect, test } from "@playwright/test";
import { dangNhapAdmin, moDonTrongAdmin } from "./ho-tro/admin";
import { khachDatDon } from "./ho-tro/dat-don";
import { canKiemTraDon, giaoDichCuaDon, tongTienDon, trangThaiDon } from "./ho-tro/db";
import { guiGiaoDich, guiGiaoDichKhongMa } from "./ho-tro/sepay";

// Đối soát VietQR (mục 6.2): nhận thiếu → Cần kiểm tra; nhận thừa → tự xác nhận kèm ghi chú Thừa;
// giao dịch không có Mã đơn → "Chưa khớp", admin gán tay vào đơn.
// Gọi thẳng webhook bằng chính hàm của app; mỗi test dùng đơn riêng.

test("VietQR nhận thiếu: đơn giữ Chờ xác nhận, gắn cờ Cần kiểm tra; admin xác nhận tay thì gỡ cờ", async ({ page }) => {
  const { maDon } = await khachDatDon(page, "vietqr");
  const tong = await tongTienDon(maDon);

  const kq = await guiGiaoDich(maDon, tong - 20_000);
  expect(kq.status).toBe(200);
  expect(await trangThaiDon(maDon)).toEqual({ trangThaiDon: "cho_xac_nhan", trangThaiThanhToan: "chua_thanh_toan" });
  expect(await canKiemTraDon(maDon)).toBe(true);

  await dangNhapAdmin(page);
  await moDonTrongAdmin(page, maDon);
  await expect(page.getByText("Cần kiểm tra", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Cần kiểm tra: có khoản chuyển khoản không tự xác nhận được")).toBeVisible();
  await expect(page.getByText(/Thiếu 20.000đ/).first()).toBeVisible();
  // Trong danh sách Giao dịch tất cả: có đúng giao dịch này, kết quả Cần kiểm tra.
  await page.goto("/admin/giao-dich?tab=tat_ca");
  const dong = page.getByRole("row").filter({ has: page.getByRole("link", { name: maDon, exact: true }) });
  await expect(dong).toContainText("Cần kiểm tra");

  // Tiền thực sự đã đủ (khách chuyển bù ngoài hệ thống): admin xác nhận đã nhận tiền → gỡ cờ.
  await moDonTrongAdmin(page, maDon);
  await page.getByRole("button", { name: "Xác nhận đã nhận tiền" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Đã nhận tiền" }).click();
  await expect(page.getByText("Đang chuẩn bị", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Cần kiểm tra: có khoản chuyển khoản không tự xác nhận được")).toHaveCount(0);
  expect(await trangThaiDon(maDon)).toEqual({ trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan" });
  expect(await canKiemTraDon(maDon)).toBe(false);
});

test("VietQR nhận thừa: tự xác nhận, ghi chú Thừa, không gắn cờ", async ({ page }) => {
  const { maDon } = await khachDatDon(page, "vietqr");
  const tong = await tongTienDon(maDon);

  const kq = await guiGiaoDich(maDon, tong + 20_000);
  expect(kq.status).toBe(200);
  expect(await trangThaiDon(maDon)).toEqual({ trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan" });
  expect(await canKiemTraDon(maDon)).toBe(false);

  await dangNhapAdmin(page);
  await moDonTrongAdmin(page, maDon);
  await expect(page.getByText(/Thừa 20.000đ/).first()).toBeVisible();
});

test("Giao dịch không có Mã đơn: vào Chưa khớp, admin gán tay, đủ tiền thì đơn được xác nhận", async ({ page }) => {
  const { maDon } = await khachDatDon(page, "vietqr");
  const tong = await tongTienDon(maDon);

  const kq = await guiGiaoDichKhongMa(tong);
  expect(kq.status).toBe(200);
  expect(await trangThaiDon(maDon)).toEqual({ trangThaiDon: "cho_xac_nhan", trangThaiThanhToan: "chua_thanh_toan" });
  expect(await giaoDichCuaDon(maDon)).toHaveLength(0);

  await dangNhapAdmin(page);
  await page.goto("/admin/giao-dich");
  await expect(page.getByText("Giao dịch có nội dung không chứa Mã đơn nào.")).toBeVisible();
  const dong = page.getByRole("row").filter({ hasText: "chuyen tien khong ghi ma" }).filter({ hasText: "Chưa khớp" });
  await expect(dong.first()).toBeVisible();

  // Gán giao dịch cuối cùng cùng số tiền (là giao dịch vừa gửi, vì danh sách xếp mới nhất lên đầu).
  const hang = dong.first();
  await hang.getByRole("textbox").fill(maDon);
  await hang.getByRole("button", { name: "Gán" }).click();
  await expect.poll(() => trangThaiDon(maDon)).toEqual({ trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan" });
  expect(await giaoDichCuaDon(maDon)).toHaveLength(1);
});
