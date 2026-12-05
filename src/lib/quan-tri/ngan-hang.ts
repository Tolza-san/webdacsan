/**
 * Ngân hàng hay dùng và mã BIN (NAPAS) để chọn nhanh trong Cài đặt → Thanh toán.
 * [P2] kiểm tra lại danh sách BIN với NAPAS/VietQR (api.vietqr.io/v2/banks) trước khi vận hành thật.
 */
export const NGAN_HANG_PHO_BIEN = [
  { bin: "970436", ten: "Vietcombank" },
  { bin: "970415", ten: "VietinBank" },
  { bin: "970418", ten: "BIDV" },
  { bin: "970405", ten: "Agribank" },
  { bin: "970407", ten: "Techcombank" },
  { bin: "970422", ten: "MB" },
  { bin: "970416", ten: "ACB" },
  { bin: "970432", ten: "VPBank" },
  { bin: "970423", ten: "TPBank" },
  { bin: "970403", ten: "Sacombank" },
  { bin: "970441", ten: "VIB" },
  { bin: "970448", ten: "OCB" },
  { bin: "970426", ten: "MSB" },
  { bin: "970443", ten: "SHB" },
  { bin: "970437", ten: "HDBank" },
] as const;
