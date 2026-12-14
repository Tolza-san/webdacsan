import { expect, test } from "@playwright/test";

// better-auth mặc định giới hạn mỗi IP 100 request/10 giây cho từng đường dẫn, và chỉ đặt lại bộ đếm
// sau 10 giây không có request. /get-session được gọi mỗi lần tải trang (header đọc phiên), nên nhiều
// khách chung IP (CGNAT, văn phòng) hay e2e chạy liên tục sẽ chạm trần: header nhận 429 và kẹt ở
// "Đăng nhập". /get-session chỉ đọc phiên của chính cookie gửi lên nên không bị giới hạn.
test("get-session không bị giới hạn tần suất (150 lần liền vẫn 200)", async ({ request }) => {
  const trangThai: number[] = [];
  for (let i = 0; i < 150; i++) trangThai.push((await request.get("/api/auth/get-session")).status());
  expect(trangThai.filter((s) => s !== 200)).toEqual([]);
});
