import { expect, test } from "@playwright/test";
import { dangNhapAdmin, moDonTrongAdmin } from "./ho-tro/admin";
import { khachDatDon } from "./ho-tro/dat-don";
import { canKiemTraDon, datTonKho, nhatKyTonKhoCuaDon, thuMoiNhat, tongTienDon, tonKho, trangThaiDon } from "./ho-tro/db";
import { guiGiaoDichCoThuLai as guiGiaoDich } from "./ho-tro/sepay";

// Admin huỷ đơn có lý do (mục 5.3): hoàn tồn kho (hoặc không), email "Đã huỷ" kèm lý do cho khách;
// tiền về muộn sau khi đơn VietQR bị huỷ → Cần kiểm tra → "Khôi phục đơn"; "Đã xử lý" gỡ cờ Cần kiểm tra.
// Mỗi test một email khách riêng để đọc đúng thư trong hộp thư dev.
const hau = Date.now().toString(36);

async function adminHuy(page: import("@playwright/test").Page, maDon: string, lyDo: string, congLai = true) {
  await moDonTrongAdmin(page, maDon);
  await page.getByRole("button", { name: "Huỷ đơn", exact: true }).click();
  const hop = page.getByRole("dialog", { name: `Huỷ đơn ${maDon}` });
  // Chưa nhập lý do thì nút Huỷ đơn bị khoá.
  await expect(hop.getByRole("button", { name: "Huỷ đơn", exact: true })).toBeDisabled();
  await hop.getByLabel("Lý do (bắt buộc)").fill(lyDo);
  if (!congLai) await hop.getByLabel(/Cộng lại tồn kho/).uncheck();
  await hop.getByRole("button", { name: "Huỷ đơn", exact: true }).click();
  await expect(page.getByText("Đã huỷ", { exact: true }).first()).toBeVisible();
}

test("Admin huỷ đơn COD kèm lý do: hoàn tồn kho, nhật ký huy_don, email Đã huỷ có lý do", async ({ page }) => {
  const email = `huy.${hau}@example.com`;
  const truoc = await tonKho();
  const { maDon } = await khachDatDon(page, "cod", email);
  expect(await tonKho()).toBe(truoc - 1);

  await dangNhapAdmin(page);
  const lyDo = "Khách không nghe máy (e2e)";
  await adminHuy(page, maDon, lyDo);

  expect(await trangThaiDon(maDon)).toMatchObject({ trangThaiDon: "da_huy" });
  expect(await tonKho()).toBe(truoc);
  const nk = await nhatKyTonKhoCuaDon(maDon);
  expect(nk.map((x) => x.lyDo)).toEqual(["don_hang", "huy_don"]);
  // Nhật ký đơn trong trang admin ghi lý do.
  await expect(page.getByText(lyDo).first()).toBeVisible();
  // Không còn nút huỷ / xác nhận.
  await expect(page.getByRole("button", { name: "Huỷ đơn", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Xác nhận đơn" })).toHaveCount(0);

  await expect.poll(async () => (await thuMoiNhat(email, "da_huy"))?.noiDungText ?? "").toContain(`Lý do: ${lyDo}`);
  expect((await thuMoiNhat(email, "da_huy"))?.tieuDe).toContain(maDon);

});

test("Admin huỷ đơn và bỏ chọn 'Cộng lại tồn kho' (hàng hỏng): tồn kho không đổi, nhật ký không có huy_don", async ({ page }) => {
  const email = `huy2.${hau}@example.com`;
  const truoc = await tonKho();
  const { maDon } = await khachDatDon(page, "cod", email);
  expect(await tonKho()).toBe(truoc - 1);

  await dangNhapAdmin(page);
  await adminHuy(page, maDon, "Hàng hoàn về bị hỏng (e2e)", false);

  expect(await trangThaiDon(maDon)).toMatchObject({ trangThaiDon: "da_huy" });
  expect(await tonKho()).toBe(truoc - 1);
  expect((await nhatKyTonKhoCuaDon(maDon)).map((x) => x.lyDo)).toEqual(["don_hang"]);
  // Bù lại để các spec sau có đủ hàng.
  await datTonKho(truoc);
});

test("VietQR bị huỷ, tiền về muộn: gắn Cần kiểm tra; admin Khôi phục đơn thì Đang chuẩn bị · Đã thanh toán, trừ lại tồn kho, gỡ cờ", async ({ page }) => {
  const email = `khoiphuc.${hau}@example.com`;
  const truoc = await tonKho();
  const { maDon } = await khachDatDon(page, "vietqr", email);
  const tong = await tongTienDon(maDon);
  expect(await tonKho()).toBe(truoc - 1);

  await dangNhapAdmin(page);
  await adminHuy(page, maDon, "Khách báo đổi ý (e2e)");
  expect(await tonKho()).toBe(truoc);

  // Chưa có tiền: không có nút Khôi phục.
  await expect(page.getByRole("button", { name: /Khôi phục đơn/ })).toHaveCount(0);

  // Tiền về đủ nhưng đơn đã huỷ: không tự xác nhận, gắn cờ.
  const kq = await guiGiaoDich(maDon, tong);
  expect(kq.status).toBe(200);
  expect(await trangThaiDon(maDon)).toEqual({ trangThaiDon: "da_huy", trangThaiThanhToan: "chua_thanh_toan" });
  expect(await canKiemTraDon(maDon)).toBe(true);

  await moDonTrongAdmin(page, maDon);
  await expect(page.getByText("Cần kiểm tra: có khoản chuyển khoản không tự xác nhận được")).toBeVisible();
  await page.getByRole("button", { name: /Khôi phục đơn/ }).click();
  const hop = page.getByRole("dialog");
  await expect(hop).toContainText("Khôi phục đơn đã huỷ?");
  await hop.getByRole("button", { name: "Khôi phục đơn" }).click();

  await expect(page.getByText("Đang chuẩn bị", { exact: true }).first()).toBeVisible();
  expect(await trangThaiDon(maDon)).toEqual({ trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan" });
  expect(await canKiemTraDon(maDon)).toBe(false);
  expect(await tonKho()).toBe(truoc - 1);
  await expect(page.getByText("Cần kiểm tra: có khoản chuyển khoản không tự xác nhận được")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Khôi phục đơn/ })).toHaveCount(0);
  // Đơn đã trả tiền thì tiếp tục giao được.
  await expect(page.getByRole("button", { name: "Giao cho hãng vận chuyển" })).toBeVisible();
  const nk = (await nhatKyTonKhoCuaDon(maDon)).map((x) => x.lyDo);
  expect(nk[0]).toBe("don_hang");
  expect(nk).toContain("huy_don");
  expect(nk).toHaveLength(3);
});

test("Tiền về muộn khi hết hàng: Khôi phục đơn chỉ trừ tồn kho xuống 0, không âm", async ({ page }) => {
  const truoc = await tonKho();
  const { maDon } = await khachDatDon(page, "vietqr", `khoiphuc0.${hau}@example.com`);
  const tong = await tongTienDon(maDon);
  await dangNhapAdmin(page);
  await adminHuy(page, maDon, "Quá hạn tay (e2e)");
  await guiGiaoDich(maDon, tong);
  try {
    await datTonKho(0); // hàng đã bán hết trong lúc chờ
    await moDonTrongAdmin(page, maDon);
    await page.getByRole("button", { name: /Khôi phục đơn/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Khôi phục đơn" }).click();
    await expect(page.getByText("Đang chuẩn bị", { exact: true }).first()).toBeVisible();
    expect(await tonKho()).toBe(0);
  } finally {
    await datTonKho(truoc);
  }
});

test("Đã xử lý: gỡ cờ Cần kiểm tra của khoản nhận thiếu, trạng thái đơn không đổi", async ({ page }) => {
  const { maDon } = await khachDatDon(page, "vietqr", `goco.${hau}@example.com`);
  const tong = await tongTienDon(maDon);
  await guiGiaoDich(maDon, tong - 20_000);
  expect(await canKiemTraDon(maDon)).toBe(true);

  await dangNhapAdmin(page);
  await moDonTrongAdmin(page, maDon);
  await page.getByRole("button", { name: /Đã xử lý/ }).click();
  const hop = page.getByRole("dialog");
  await expect(hop).toContainText("Gỡ cờ Cần kiểm tra?");
  await hop.getByRole("button", { name: "Đã xử lý" }).click();
  await expect(page.getByText("Cần kiểm tra: có khoản chuyển khoản không tự xác nhận được")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Đã xử lý/ })).toHaveCount(0);
  expect(await canKiemTraDon(maDon)).toBe(false);
  expect(await trangThaiDon(maDon)).toEqual({ trangThaiDon: "cho_xac_nhan", trangThaiThanhToan: "chua_thanh_toan" });
  // Đơn vẫn chờ tiền: còn nút xác nhận tay.
  await expect(page.getByRole("button", { name: "Xác nhận đã nhận tiền" })).toBeVisible();
});
