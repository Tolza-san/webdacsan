import { describe, expect, it } from "vitest";
import { tuyChonSinhOtp } from "./otp-dev";

describe("tuyChonSinhOtp", () => {
  it("local: mã cố định 000000", () => {
    expect(tuyChonSinhOtp("local").generateOTP?.()).toBe("000000");
  });

  it("preview và production: không có khoá generateOTP (để Better Auth dùng hàm mặc định)", () => {
    expect("generateOTP" in tuyChonSinhOtp("preview")).toBe(false);
    expect("generateOTP" in tuyChonSinhOtp("production")).toBe(false);
  });
});
