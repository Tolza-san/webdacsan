import { describe, expect, it } from "vitest";
import { emailOtp } from "./otp";

const cuaHang = { ten: "Đặc Sản Quê Nhà", khauHieu: "k", phapLy: { tenChuThe: "A", diaChi: "B", mst: "1", sdt: "0912345678", email: "a@b.vn" } };

describe("emailOtp", () => {
  it("mặc định là mã đăng nhập (mục 9.2)", async () => {
    const thu = await emailOtp(cuaHang, "123456");
    expect(thu.tieuDe).toBe("Mã đăng nhập Đặc Sản Quê Nhà: 123456");
    expect(thu.text).toContain("Không chia sẻ mã này cho ai, kể cả nhân viên cửa hàng.");
  });

  it("mã xoá tài khoản: tiêu đề riêng, vẫn cảnh báo không chia sẻ, phần nội dung không có link", async () => {
    const thu = await emailOtp(cuaHang, "654321", "xoa_tai_khoan");
    expect(thu.tieuDe).toBe("Mã xác nhận xoá tài khoản Đặc Sản Quê Nhà: 654321");
    expect(thu.text).toContain("654321");
    expect(thu.text).toContain("Không chia sẻ mã này cho ai");
    expect(thu.text).not.toMatch(/https?:\/\//);
  });
});
