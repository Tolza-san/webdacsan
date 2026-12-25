import Link from "next/link";
import type { CauHinh } from "@/lib/doc-du-lieu";
import { LINK_FOOTER } from "@/lib/chinh-sach";
import { NutLienKetNgoai } from "./lien-ket-ngoai";
import { MoTheMoi } from "./mo-the-moi";

/**
 * Footer mọi trang (mục 10.6): thông tin pháp lý đọc từ Cấu hình cửa hàng + 8 link.
 * Máy tính: 3 cột. Điện thoại: link gom trong mục mở rộng, chừa chỗ cho thanh tab.
 */
export function Footer({ cauHinh }: { cauHinh: CauHinh }) {
  const dkkd = [
    cauHinh.phapLySoDkkd && `Số ĐKKD: ${cauHinh.phapLySoDkkd}`,
    cauHinh.phapLyNgayCapDkkd && `cấp ngày ${cauHinh.phapLyNgayCapDkkd}`,
    cauHinh.phapLyNoiCapDkkd && `tại ${cauHinh.phapLyNoiCapDkkd}`,
  ]
    .filter(Boolean)
    .join(", ");
  const dong = [
    cauHinh.phapLyTenChuThe,
    cauHinh.phapLyDiaChi && `Địa chỉ: ${cauHinh.phapLyDiaChi}`,
    cauHinh.phapLyNguoiDaiDien && `Người đại diện: ${cauHinh.phapLyNguoiDaiDien}`,
    dkkd,
    cauHinh.phapLyMst && `MST: ${cauHinh.phapLyMst}`,
    cauHinh.phapLySdt && `Điện thoại: ${cauHinh.phapLySdt}`,
    cauHinh.phapLyEmail && `Email: ${cauHinh.phapLyEmail}`,
  ].filter(Boolean);

  const links = (
    <ul className="grid text-sm md:gap-1.5">
      {LINK_FOOTER.map((l) => (
        <li key={l.duongDan}>
          {/* Điện thoại: mỗi link cao 44px để chạm không nhầm dòng bên cạnh. */}
          <Link href={l.duongDan} className="flex min-h-11 items-center hover:text-gold hover:underline md:inline md:min-h-0">
            {l.tieuDe}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <footer className="mt-20 bg-son-mai pb-20 text-[#f1e3c6]/80 md:pb-0">
      <div className="mx-auto grid khung-cua-hang gap-8 px-4 py-12 md:grid-cols-[1fr_1fr_1.3fr]">
        <div>
          <p className="font-heading text-2xl text-gold">{cauHinh.tenCuaHang}</p>
          {(cauHinh.lienHeZalo || cauHinh.lienHeFacebook) && (
            <div className="mt-4 text-sm">
              <p>Kết nối với Cửa hàng</p>
              <NutLienKetNgoai lienKet={{ zalo: cauHinh.lienHeZalo, facebook: cauHinh.lienHeFacebook }} className="hover:[&_a]:text-gold" />
            </div>
          )}
        </div>
        <div className="hidden md:block">{links}</div>
        <details className="md:hidden">
          <summary className="flex min-h-11 cursor-pointer items-center">Chính sách & hỗ trợ</summary>
          <div className="mt-1">{links}</div>
        </details>
        <div className="space-y-1 text-xs leading-relaxed">
          {dong.length > 0 ? dong.map((d) => <p key={d}>{d}</p>) : <p>Thông tin pháp lý đang cập nhật.</p>}
          {cauHinh.phapLyLinkThongBao && cauHinh.phapLyAnhThongBao && (
            <a href={cauHinh.phapLyLinkThongBao} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh của Bộ Công Thương, giữ nguyên tệp gốc */}
              <img src={cauHinh.phapLyAnhThongBao} alt="Đã thông báo Bộ Công Thương" width={150} height={57} />
              <MoTheMoi />
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
