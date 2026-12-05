import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NutIn } from "@/components/cua-hang/nut-in";
import { getDb } from "@/db";
import { donHang } from "@/db/schema";
import { TEN_PHUONG_THUC } from "@/lib/don-hang/nhan";
import { dinhDangNgay, dinhDangTien } from "@/lib/dinh-dang";
import { getEnv } from "@/lib/env";
import { duLieuEmailDon } from "@/lib/thong-bao/notify";

export const metadata: Metadata = { title: "Bản in đơn hàng", robots: { index: false, follow: false } };

/** Bản in có đủ nội dung hợp đồng như email xác nhận (mục 5.5, 9.2). */
export default function TrangIn({ params }: PageProps<"/don-hang/[token]/in">) {
  return (
    <Suspense fallback={null}>
      <NoiDung params={params} />
    </Suspense>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/don-hang/[token]/in">, "params">) {
  const { token } = await params;
  const db = getDb();
  const [don] = /^[A-Za-z0-9_-]{20,100}$/.test(token)
    ? await db.select({ id: donHang.id }).from(donHang).where(eq(donHang.token, token))
    : [];
  if (!don) notFound();
  const d = await duLieuEmailDon(db, don.id, getEnv().APP_URL);

  return (
    <article className="mx-auto max-w-2xl px-6 py-10 text-sm leading-relaxed print:p-0">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-heading text-2xl">{d.cuaHang.ten}</p>
          <p className="text-stone-600">Đơn hàng {d.don.maDon} · đặt ngày {dinhDangNgay(d.don.taoLuc)}</p>
        </div>
        <NutIn />
      </div>
      <div className="my-6 h-px bg-bronze" />

      <h2 className="font-semibold">Hàng đặt mua</h2>
      <table className="mt-2 w-full">
        <tbody>
          {d.don.dong.map((x, i) => (
            <tr key={i} className="border-b border-stone-200 align-top">
              <td className="py-2">
                {x.ten}
                {x.tenQuyCach && ` – ${x.tenQuyCach}`}
                {x.thanhPhan?.map((tp) => (
                  <span key={tp.ten + tp.quyCach} className="block text-xs text-stone-600">
                    • {tp.ten} – {tp.quyCach} × {tp.soLuong}
                  </span>
                ))}
              </td>
              <td className="py-2 text-right whitespace-nowrap">
                {dinhDangTien(x.donGia)} × {x.soLuong}
              </td>
              <td className="py-2 text-right">{dinhDangTien(x.thanhTien)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-3 space-y-1">
        <div className="flex justify-between"><dt>Tiền hàng</dt><dd>{dinhDangTien(d.don.tienHang)}</dd></div>
        {d.don.tienGiam > 0 && (
          <div className="flex justify-between"><dt>Giảm giá {d.don.maGiamGia}</dt><dd>-{dinhDangTien(d.don.tienGiam)}</dd></div>
        )}
        <div className="flex justify-between">
          <dt>Phí ship ({d.don.vungGiaoTen}, {d.don.canNangTinhPhi})</dt>
          <dd>{d.don.phiShip === 0 ? "Miễn phí" : dinhDangTien(d.don.phiShip)}</dd>
        </div>
        <div className="flex justify-between font-semibold"><dt>Tổng</dt><dd>{dinhDangTien(d.don.tongTien)}</dd></div>
      </dl>
      <p className="text-xs text-stone-600">Giá đã gồm thuế.</p>

      <h2 className="mt-6 font-semibold">Người nhận</h2>
      <p>
        {d.don.nguoiNhan.hoTen} · {d.don.nguoiNhan.sdt} · {d.don.nguoiNhan.email}
        <br />
        {d.don.nguoiNhan.diaChi}
        {d.don.nguoiNhan.ghiChu && <><br />Ghi chú: {d.don.nguoiNhan.ghiChu}</>}
        <br />
        {TEN_PHUONG_THUC[d.don.phuongThuc]}
      </p>

      <h2 className="mt-6 font-semibold">Người bán</h2>
      <p>
        {d.cuaHang.phapLy.tenChuThe}
        <br />
        {d.cuaHang.phapLy.diaChi}
        <br />
        MST: {d.cuaHang.phapLy.mst} · {d.cuaHang.phapLy.sdt} · {d.cuaHang.phapLy.email}
      </p>

      <h2 className="mt-6 font-semibold">Giao hàng, đổi trả, huỷ đơn</h2>
      <p>
        Bạn được kiểm hàng khi nhận. Bạn có thể tự huỷ đơn trên trang đơn hàng khi đơn còn ở trạng thái Chờ xác nhận
        và chưa thanh toán; sau đó vui lòng liên hệ chúng tôi. Chi tiết theo các chính sách bạn đã đồng ý:
      </p>
      <ul className="mt-1 list-disc pl-5">
        {d.chinhSach.map((c) => (
          <li key={c.url}>
            {c.tieuDe} (phiên bản {c.soPhienBan}): {c.url}
          </li>
        ))}
        <li>Giải quyết khiếu nại: {d.linkKhieuNai}</li>
      </ul>
    </article>
  );
}
