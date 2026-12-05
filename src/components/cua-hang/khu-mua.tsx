"use client";

import { Tabs } from "@base-ui/react/tabs";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { ChiTietDacSan } from "@/lib/danh-muc-hang/xem";
import { nhanTonKho } from "@/lib/danh-muc-hang/xem";
import { dinhDangTien } from "@/lib/dinh-dang";
import { SO_LUONG_TOI_DA } from "@/lib/tien/tinh-tien-don";
import { cn } from "@/lib/utils";
import { NhanNho } from "./nhan-nho";
import { NutThemVaoGio } from "./nut-them-vao-gio";

/** Chỉ những gì cột mua cần; dựng tường minh ở trang để không gửi thừa dữ liệu xuống trình duyệt. */
export type KhuMuaProps = {
  dacSan: {
    slug: string;
    ten: string;
    cauChuyen: string;
    nhan: ChiTietDacSan["nhan"];
    diaDanh: { slug: string; ten: string; tenMien: string };
    hopQuaChua: { slug: string; ten: string }[];
    quyCach: { slug: string; ten: string; khoiLuongTinh: string; giaBan: number; giaGoc: number | null; tonKho: number }[];
  };
  nhanDon: boolean;
  nguongSapHet: number;
  phiShipTu: number;
  nguongMienPhi: number | null;
};

type QuyCach = KhuMuaProps["dacSan"]["quyCach"][number];
const conHang = (q: QuyCach) => q.tonKho > 0;
const macDinh = (qcs: QuyCach[]) => (qcs.find(conHang) ?? qcs[0])?.slug;

/** Bản đọc `?quy-cach=` từ URL. Phải nằm trong <Suspense> (fallback là <KhuMua /> không có URL). */
export function KhuMuaTheoUrl(props: KhuMuaProps) {
  const slug = useSearchParams().get("quy-cach");
  const qc = props.dacSan.quyCach.find((q) => q.slug === slug);
  return <KhuMua {...props} chonBanDau={qc && conHang(qc) ? qc.slug : undefined} dongBoUrl />;
}

/**
 * Cột mua. Máy tính (C): dính bên phải, chọn Quy cách bằng ô chọn. Điện thoại (M2): chip
 * Quy cách (radio gốc của trình duyệt, dùng được phím mũi tên), nút ngay trong trang.
 * Thông tin chi tiết dùng mục mở rộng ở cả hai kích thước.
 */
export function KhuMua({
  dacSan,
  nhanDon,
  nguongSapHet,
  phiShipTu,
  nguongMienPhi,
  chonBanDau,
  dongBoUrl = false,
}: KhuMuaProps & { chonBanDau?: string; dongBoUrl?: boolean }) {
  const [chon, setChon] = useState(chonBanDau ?? macDinh(dacSan.quyCach));
  const [soLuong, setSoLuong] = useState(1);

  const qc = dacSan.quyCach.find((q) => q.slug === chon) ?? dacSan.quyCach[0];
  const tonKho = nhanTonKho(qc.tonKho, nguongSapHet);
  const toiDa = Math.max(1, Math.min(SO_LUONG_TOI_DA, qc.tonKho));
  const hetHang = !conHang(qc);

  function chonQuyCach(slug: string) {
    setChon(slug);
    setSoLuong(1);
    if (dongBoUrl) {
      const thamSo = new URLSearchParams(window.location.search);
      thamSo.set("quy-cach", slug);
      window.history.replaceState(null, "", `?${thamSo}${window.location.hash}`);
    }
  }

  const doiSoLuong = (buoc: number) => setSoLuong((n) => Math.min(toiDa, Math.max(1, n + buoc)));

  const dongShip = (
    <>
      Ship từ {dinhDangTien(phiShipTu)}
      {nguongMienPhi !== null && <> · Miễn phí từ {dinhDangTien(nguongMienPhi)}</>}
    </>
  );

  const nhan: [string, string | null][] = [
    ["Tên hàng hoá", dacSan.nhan.tenHangHoa],
    ["Thành phần", dacSan.nhan.thanhPhan],
    ["Khối lượng tịnh", qc.khoiLuongTinh],
    ["Xuất xứ", dacSan.nhan.xuatXu],
    ["Đơn vị chịu trách nhiệm", `${dacSan.nhan.donViChiuTrachNhiem}, ${dacSan.nhan.diaChiDonVi}`],
    ["Hạn sử dụng", dacSan.nhan.hanSuDung],
    ["Hướng dẫn sử dụng", dacSan.nhan.huongDanSuDung],
    ["Hướng dẫn bảo quản", dacSan.nhan.huongDanBaoQuan],
    ["Cảnh báo", dacSan.nhan.canhBao],
    ["Thông tin dinh dưỡng", dacSan.nhan.thongTinDinhDuong],
    ["Số tự công bố", dacSan.nhan.soTuCongBo],
  ];

  return (
    <div className="px-4 md:sticky md:top-20 md:h-fit md:px-0">
      <Link href={`/dia-danh/${dacSan.diaDanh.slug}`}>
        <NhanNho>
          {dacSan.diaDanh.ten}
          <span className="hidden md:inline"> · {dacSan.diaDanh.tenMien}</span>
        </NhanNho>
      </Link>
      <h1 className="mt-2 font-heading text-2xl leading-tight md:text-4xl">{dacSan.ten}</h1>
      <p className="mt-2 text-2xl md:mt-4" aria-live="polite" aria-atomic="true">
        {dinhDangTien(qc.giaBan)}{" "}
        {qc.giaGoc && qc.giaGoc > qc.giaBan && (
          <s className="text-base text-stone-600">
            <span className="sr-only">Giá gốc </span>
            {dinhDangTien(qc.giaGoc)}
          </s>
        )}
      </p>

      {/* Điện thoại: chip. Hết hàng thì vô hiệu và ghi rõ cho trình đọc màn hình. */}
      <fieldset className="mt-3 md:hidden">
        <legend className="sr-only">Quy cách</legend>
        <div className="flex flex-wrap gap-2">
          {dacSan.quyCach.map((q) => (
            <label key={q.slug} className="relative">
              <input
                type="radio"
                name="quy-cach"
                value={q.slug}
                checked={q.slug === qc.slug}
                disabled={!conHang(q)}
                onChange={() => chonQuyCach(q.slug)}
                className="peer sr-only"
              />
              <span className="block cursor-pointer rounded-full border border-stone-500 px-4 py-2 text-sm peer-checked:border-son-mai peer-checked:bg-son-mai peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-son-mai peer-disabled:cursor-not-allowed peer-disabled:text-stone-600 peer-disabled:line-through">
                {q.ten}
                {!conHang(q) && <span className="sr-only"> (hết hàng)</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="mt-5 hidden md:block">
        <span className="sr-only">Quy cách</span>
        <select
          value={qc.slug}
          onChange={(e) => chonQuyCach(e.target.value)}
          className="w-full border border-stone-500 bg-white px-3 py-3"
        >
          {dacSan.quyCach.map((q) => (
            <option key={q.slug} value={q.slug} disabled={!conHang(q)}>
              {q.ten} · {dinhDangTien(q.giaBan)}
              {conHang(q) ? "" : " (hết hàng)"}
            </option>
          ))}
        </select>
      </label>

      <p className="mt-2 text-sm" aria-live="polite" aria-atomic="true">
        <span
          className={cn(
            tonKho.loai === "con_hang" && "text-emerald-800",
            tonKho.loai === "het_hang" && "text-red-700",
            tonKho.loai === "sap_het" && "text-bronze-dam",
          )}
        >
          {tonKho.chu}
        </span>
        <span className="md:hidden"> · {dongShip}</span>
      </p>

      <div className="mt-4 flex gap-3">
        <div className="flex items-center rounded-full border border-stone-500 md:rounded-none">
          {/* aria-disabled thay cho disabled để không mất focus khi chạm giới hạn. */}
          <button type="button" aria-label="Giảm số lượng" aria-disabled={soLuong <= 1} onClick={() => doiSoLuong(-1)} className="h-11 w-10 aria-disabled:opacity-30">
            −
          </button>
          <span role="status" className="w-8 text-center">
            <span className="sr-only">Số lượng: </span>
            {soLuong}
          </span>
          <button type="button" aria-label="Tăng số lượng" aria-disabled={soLuong >= toiDa || hetHang} onClick={() => doiSoLuong(1)} className="h-11 w-10 aria-disabled:opacity-30">
            +
          </button>
        </div>
        <NutThemVaoGio
          dong={{ loai: "quy_cach", dacSan: dacSan.slug, quyCach: qc.slug, soLuong }}
          disabled={!nhanDon || hetHang}
          className="flex-1 rounded-full md:rounded-none"
        >
          {!nhanDon ? "Sắp mở bán" : hetHang ? "Hết hàng" : <span className="md:uppercase">Thêm vào giỏ</span>}
        </NutThemVaoGio>
      </div>

      <p className="mt-3 hidden text-xs text-stone-600 md:block">
        {dongShip}
        {dacSan.hopQuaChua.length > 0 && (
          <>
            {" "}· Có trong{" "}
            {dacSan.hopQuaChua.map((h, i) => (
              <span key={h.slug}>
                {i > 0 && ", "}
                <Link href={`/hop-qua/${h.slug}`} className="underline">
                  {h.ten}
                </Link>
              </span>
            ))}
          </>
        )}
      </p>

      <ThongTinThem
        muc={[
          { ma: "cau-chuyen", tieuDe: "Câu chuyện", tab: "Câu chuyện", noiDung: <p className="text-sm leading-relaxed">{dacSan.cauChuyen}</p> },
          {
            ma: "nhan",
            tieuDe: "Thông tin nhãn",
            tab: "Nhãn",
            noiDung: (
              <dl className="grid grid-cols-[130px_1fr] gap-x-3 gap-y-1.5 text-sm">
                {nhan
                  .filter((n): n is [string, string] => Boolean(n[1]))
                  .map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-stone-600">{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
              </dl>
            ),
          },
          {
            ma: "giao-hang",
            tieuDe: "Giao hàng & đổi trả",
            tab: "Giao hàng",
            noiDung: (
              <p className="text-sm">
                Giao toàn quốc. Được kiểm hàng khi nhận. Xem{" "}
                <Link href="/chinh-sach/van-chuyen" className="underline">
                  chính sách vận chuyển
                </Link>{" "}
                và{" "}
                <Link href="/chinh-sach/doi-tra" className="underline">
                  đổi trả
                </Link>
                .
              </p>
            ),
          },
        ]}
      />
    </div>
  );
}

type MucThongTin = { ma: string; tieuDe: string; tab: string; noiDung: React.ReactNode };

/**
 * Câu chuyện · Nhãn · Giao hàng. Điện thoại (M2): tab dạng viên thuốc. Máy tính (C): các mục
 * xổ xuống, mục đầu mở sẵn. Cùng một nội dung, hai cách trình bày theo kích thước màn hình.
 */
function ThongTinThem({ muc }: { muc: MucThongTin[] }) {
  return (
    <>
      <Tabs.Root defaultValue={muc[0].ma} className="mt-6 md:hidden">
        <Tabs.List aria-label="Thông tin thêm" className="flex rounded-full bg-cream-deep p-1">
          {muc.map((m) => (
            <Tabs.Tab
              key={m.ma}
              value={m.ma}
              className="flex-1 rounded-full py-2 text-sm text-stone-700 outline-none focus-visible:ring-2 focus-visible:ring-son-mai data-active:bg-white data-active:font-medium data-active:text-navy data-active:shadow-sm"
            >
              {m.tab}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {muc.map((m) => (
          <Tabs.Panel key={m.ma} value={m.ma} className="mt-4">
            {m.noiDung}
          </Tabs.Panel>
        ))}
      </Tabs.Root>

      <div className="mt-6 hidden border-t border-stone-300 md:block">
        {muc.map((m, i) => (
          <details key={m.ma} open={i === 0} className="border-b border-stone-300 py-4">
            <summary className="cursor-pointer font-heading text-lg">{m.tieuDe}</summary>
            <div className="mt-3">{m.noiDung}</div>
          </details>
        ))}
      </div>
    </>
  );
}
