/** Định dạng hiển thị kiểu Việt Nam, không phụ thuộc locale của máy chạy (server và trình duyệt giống nhau). */

const nhomNghin = (n: number) => String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export function dinhDangTien(soTien: number): string {
  return `${soTien < 0 ? "-" : ""}${nhomNghin(Math.abs(soTien))}đ`;
}

export function dinhDangCanNang(gram: number): string {
  if (gram < 1_000) return `${gram}g`;
  return `${String(Math.round(gram / 10) / 100).replace(".", ",")}kg`;
}

const NGAY_VN = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** Ngày theo giờ Việt Nam, dạng dd/mm/yyyy (thời gian lưu UTC, mục 2). */
export function dinhDangNgay(thoiDiem: Date): string {
  return NGAY_VN.format(thoiDiem);
}

const GIO_VN = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Giờ theo giờ Việt Nam, dạng HH:mm (24 giờ). */
export function dinhDangGio(thoiDiem: Date): string {
  return GIO_VN.format(thoiDiem);
}
