import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NhanNho } from "@/components/cua-hang/nhan-nho";
import { KhoiVietQr } from "@/components/cua-hang/khoi-vietqr";
import { NutHuyDon } from "@/components/cua-hang/nut-huy-don";
import { after, connection } from "next/server";
import { getDb } from "@/db";
import { quetDonQuaHan } from "@/lib/don-hang/thao-tac";
import { getEnv } from "@/lib/env";
import { notify } from "@/lib/thong-bao/notify";
import { linkTraCuu, thaoTacHopLe } from "@/lib/don-hang/may-trang-thai";
import { layDonTheoToken } from "@/lib/don-hang/doc-don";
import { TEN_PHUONG_THUC, TEN_TRANG_THAI_DON, TEN_TRANG_THAI_THANH_TOAN } from "@/lib/don-hang/nhan";
import { dinhDangCanNang, dinhDangNgay, dinhDangTien } from "@/lib/dinh-dang";
import { MoTheMoi } from "@/components/cua-hang/mo-the-moi";

export const metadata: Metadata = { title: "Đơn hàng", robots: { index: false, follow: false } };

const TEN_VUNG = { noi_tinh: "Nội tỉnh", noi_mien: "Nội miền", lien_mien: "Liên miền" } as const;

/** Trang đơn (mục 5.5). Lưu đơn vào tài khoản: bước 8. */
export default function TrangDon({ params }: PageProps<"/don-hang/[token]">) {
  return (
    <Suspense fallback={<div className="mx-auto min-h-[60vh] max-w-3xl" />}>
      <NoiDung params={params} />
    </Suspense>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/don-hang/[token]">, "params">) {
  const { token } = await params;
  // Quét trước khi dùng (mục 5.4): đơn VietQR quá hạn được huỷ trước khi hiển thị.
  // connection(): đoạn này dùng thời gian hiện tại nên chỉ chạy lúc có request, không prerender.
  await connection();
  const db = getDb();
  const daHuy = await quetDonQuaHan(db, new Date());
  if (daHuy.length > 0) after(async () => { for (const id of daHuy) await notify("huy_qua_han", id, { db, env: getEnv() }); });
  const don = await layDonTheoToken(token);
  if (!don) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-14">
      <NhanNho>Đơn hàng</NhanNho>
      <h1 className="mt-2 font-heading text-3xl md:text-4xl">{don.maDon}</h1>
      <p className="mt-1 text-sm text-stone-600">Đặt ngày {dinhDangNgay(don.taoLuc)}</p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <span className="bg-cream-deep px-3 py-1">
          <span className="sr-only">Trạng thái đơn: </span>
          <span>{TEN_TRANG_THAI_DON[don.trangThaiDon]}</span>
        </span>
        <span className="bg-cream-deep px-3 py-1">
          <span className="sr-only">Thanh toán: </span>
          <span>{TEN_TRANG_THAI_THANH_TOAN[don.trangThaiThanhToan]}</span>
        </span>
      </div>

      {don.phuongThuc === "cod" && don.trangThaiDon === "cho_xac_nhan" && (
        <p className="mt-6 border-l-4 border-gold bg-cream-deep p-4">
          Cảm ơn bạn đã đặt hàng. Chúng tôi sẽ gọi cho bạn để xác nhận đơn. Bạn thanh toán khi nhận hàng.
        </p>
      )}

      {don.phuongThuc === "vietqr" &&
        don.trangThaiDon === "cho_xac_nhan" &&
        don.trangThaiThanhToan === "chua_thanh_toan" &&
        don.taiKhoanNhan &&
        don.hanThanhToan && (
          <KhoiVietQr token={token} maDon={don.maDon} tongTien={don.tongTien} hanThanhToan={don.hanThanhToan} taiKhoan={don.taiKhoanNhan} />
        )}

      {don.phuongThuc === "vietqr" && don.trangThaiThanhToan === "da_thanh_toan" && don.trangThaiDon === "dang_chuan_bi" && (
        <p className="mt-6 border-l-4 border-gold bg-cream-deep p-4">Chúng tôi đã nhận thanh toán. Đơn đang được chuẩn bị.</p>
      )}

      {don.trangThaiDon === "dang_giao" && don.maVanDon && (
        <p className="mt-6 border-l-4 border-gold bg-cream-deep p-4">
          Đơn đang được giao bởi {don.hangVanChuyen}. Mã vận đơn:{" "}
          {linkTraCuu(don.hangVanChuyen ?? "", don.maVanDon) ? (
            <a href={linkTraCuu(don.hangVanChuyen ?? "", don.maVanDon)!} target="_blank" rel="noopener noreferrer" className="underline">
              {don.maVanDon}
              <MoTheMoi />
            </a>
          ) : (
            don.maVanDon
          )}
          . Bạn được kiểm hàng khi nhận.
        </p>
      )}

      <section className="mt-10">
        <h2 className="font-heading text-2xl">Hàng đã đặt</h2>
        <ul className="mt-4 divide-y divide-stone-200 border-y border-stone-200">
          {don.dong.map((d) => (
            <li key={d.id} className="flex justify-between gap-4 py-3 text-sm">
              <div>
                <p className="font-medium">{d.ten}</p>
                <p className="text-stone-600">
                  {d.tenQuyCach ? `${d.tenQuyCach} · ` : ""}
                  {dinhDangTien(d.donGia)} × {d.soLuong}
                </p>
                {d.thanhPhan && (
                  <ul className="mt-1 text-xs text-stone-600">
                    {d.thanhPhan.map((tp) => (
                      <li key={tp.quyCachId}>
                        • {tp.dacSan} – {tp.quyCach} × {tp.soLuong}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <p>{dinhDangTien(d.donGia * d.soLuong)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 text-sm">
          <div className="flex justify-between">
            <dt>Tiền hàng</dt>
            <dd>{dinhDangTien(don.tienHang)}</dd>
          </div>
          {don.tienGiam > 0 && (
            <div className="flex justify-between">
              <dt>Giảm giá{don.maGiamGia ? ` (${don.maGiamGia.ma})` : ""}</dt>
              <dd>-{dinhDangTien(don.tienGiam)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt>
              Phí ship · {TEN_VUNG[don.vungGiao]} · {dinhDangCanNang(don.canNangTinhPhiGram)}
            </dt>
            <dd>{don.phiShip === 0 ? "Miễn phí" : dinhDangTien(don.phiShip)}</dd>
          </div>
          <div className="flex justify-between border-t border-stone-300 pt-2 text-base font-semibold">
            <dt>Tổng</dt>
            <dd>{dinhDangTien(don.tongTien)}</dd>
          </div>
        </dl>
        <p className="mt-1 text-xs text-stone-600">Giá đã gồm thuế.</p>
      </section>

      <section className="mt-10">
        <h2 className="font-heading text-2xl">Giao tới</h2>
        <p className="mt-3 text-sm leading-relaxed">
          {don.hoTen} · {don.sdt}
          <br />
          {don.diaChiChiTiet}, {don.xaTen}, {don.tinhTen}
          {don.ghiChu && (
            <>
              <br />
              Ghi chú: {don.ghiChu}
            </>
          )}
          <br />
          {TEN_PHUONG_THUC[don.phuongThuc]}
        </p>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href={`/don-hang/${token}/in`} target="_blank" className="border border-son-mai px-6 py-3 hover:bg-son-mai/5">
          In / Lưu PDF
          <MoTheMoi />
        </Link>
        <Link href="/" className="px-6 py-3 underline">
          Tiếp tục mua sắm
        </Link>
        {thaoTacHopLe(don, "khach").includes("khach_huy") && <NutHuyDon token={token} />}
      </div>
      <p className="mt-6 text-xs text-stone-600">
        Hãy giữ lại đường dẫn trang này hoặc email xác nhận để theo dõi đơn. Bạn cũng có thể tra cứu bằng Mã đơn và số
        điện thoại tại{" "}
        <Link href="/tra-cuu-don" className="underline">
          Tra cứu đơn hàng
        </Link>
        .
      </p>
    </div>
  );
}
