import type { AppEnv } from "@/lib/env";

/**
 * Tùy chọn sinh OTP cho plugin emailOTP của Better Auth.
 * Chỉ local dùng mã cố định 000000 (mục 15.2). Nơi khác KHÔNG được có khoá `generateOTP`:
 * `generateOTP: undefined` ghi đè hàm sinh mã mặc định và làm gửi mã lỗi 500.
 */
export function tuyChonSinhOtp(appEnv: AppEnv): { generateOTP?: () => string } {
  return appEnv === "local" ? { generateOTP: () => "000000" } : {};
}
