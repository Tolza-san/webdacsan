import { dinhDangTien } from "@/lib/dinh-dang";
import { NutChep } from "./nut-chep";

const GIO_VN = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** Khối thanh toán VietQR trên trang đơn (mục 5.5): QR to, hạn, Lưu ảnh QR, các dòng có nút Chép. */
export function KhoiVietQr({
  token,
  maDon,
  tongTien,
  hanThanhToan,
  taiKhoan,
}: {
  token: string;
  maDon: string;
  tongTien: number;
  hanThanhToan: Date;
  taiKhoan: { tenNganHang: string; soTaiKhoan: string; tenChuTaiKhoan: string };
}) {
  const anhQr = `/api/qr/${token}.png`;
  const dong: [string, string, string][] = [
    ["Số tiền", dinhDangTien(tongTien), String(tongTien)],
    ["Nội dung", maDon, maDon],
    ["Số tài khoản", taiKhoan.soTaiKhoan, taiKhoan.soTaiKhoan],
  ];
  return (
    <section aria-labelledby="tieu-de-qr" className="mt-6 border border-gold bg-cream-deep p-5 md:p-6">
      <h2 id="tieu-de-qr" className="font-heading text-2xl">Chuyển khoản để hoàn tất đơn</h2>
      <p className="mt-1 text-sm">
        Vui lòng chuyển trước <strong>{GIO_VN.format(hanThanhToan)}</strong>. Quá hạn đơn sẽ tự huỷ.
      </p>
      <div className="mt-4 grid gap-6 md:grid-cols-[240px_1fr] md:items-start">
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh QR sinh ở server, không cần tối ưu */}
          <img src={anhQr} alt={`Mã VietQR chuyển ${dinhDangTien(tongTien)} cho đơn ${maDon}`} width={240} height={240} className="mx-auto bg-white" />
          <a href={anhQr} download={`${maDon}.png`} className="mt-3 inline-block border border-son-mai px-4 py-2 text-sm">
            Lưu ảnh QR
          </a>
          <p className="mt-2 text-xs text-stone-600">Lưu ảnh rồi chọn quét từ ảnh trong app ngân hàng.</p>
        </div>
        <div>
          <dl className="space-y-3 text-sm">
            {dong.map(([nhan, hien, chep]) => (
              <div key={nhan} className="flex items-center justify-between gap-3 border-b border-stone-300 pb-2">
                <div>
                  <dt className="text-stone-600">{nhan}</dt>
                  <dd className="text-base font-semibold">{hien}</dd>
                </div>
                <NutChep giaTri={chep} nhan={nhan.toLowerCase()} />
              </div>
            ))}
            <div>
              <dt className="text-stone-600">Ngân hàng</dt>
              <dd>
                {taiKhoan.tenNganHang} · {taiKhoan.tenChuTaiKhoan}
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-stone-600">
            Giữ nguyên nội dung chuyển khoản là Mã đơn {maDon} để đơn được xác nhận tự động.
          </p>
        </div>
      </div>
    </section>
  );
}
