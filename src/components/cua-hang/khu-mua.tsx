"use client";

import { CalendarClock, ChevronDown, MapPin, PackageCheck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type RefObject } from "react";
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
 * Cột mua. Máy tính (C): dính bên phải, chọn Quy cách bằng ô chọn. Điện thoại: mỗi Quy cách một
 * dòng kèm giá (radio gốc của trình duyệt, dùng được phím mũi tên), nút ngay trong trang; cuộn qua nút
 * thì hiện thanh mua dính đáy. Thông tin chi tiết dùng mục mở rộng ở cả hai kích thước.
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
  const hangNut = useRef<HTMLDivElement>(null);
  const daCuonQuaNut = useDaCuonQua(hangNut);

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
      {/* Điện thoại: nới vùng chạm lên 44px mà không đẩy bố cục (lề âm bù phần đệm). */}
      <Link href={`/dia-danh/${dacSan.diaDanh.slug}`} className="-my-3.5 inline-block min-w-11 py-3.5 md:my-0 md:min-w-0 md:py-0">
        <NhanNho>
          {dacSan.diaDanh.ten}
          <span className="hidden md:inline"> · {dacSan.diaDanh.tenMien}</span>
        </NhanNho>
      </Link>
      <div className="mt-1 flex items-baseline justify-between gap-4 md:mt-2 md:block">
        <h1 className="font-heading text-2xl leading-tight md:text-4xl">{dacSan.ten}</h1>
        <p className="shrink-0 text-xl md:mt-4 md:text-2xl" aria-live="polite" aria-atomic="true">
          <Gia qc={qc} />
        </p>
      </div>

      {/* Điện thoại: mỗi Quy cách một dòng, thấy ngay giá để so sánh. */}
      <fieldset className="mt-4 md:hidden">
        <legend className="sr-only">Quy cách</legend>
        <div className="space-y-2">
          {dacSan.quyCach.map((q) => (
            <label key={q.slug} className="relative block">
              <input
                type="radio"
                name="quy-cach"
                value={q.slug}
                checked={q.slug === qc.slug}
                disabled={!conHang(q)}
                onChange={() => chonQuyCach(q.slug)}
                className="peer sr-only"
              />
              <span className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border border-stone-500 px-4 py-2 text-sm peer-checked:border-son-mai peer-checked:bg-cream-deep peer-checked:ring-1 peer-checked:ring-son-mai peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-son-mai peer-disabled:cursor-not-allowed peer-disabled:border-stone-300 peer-disabled:text-stone-600">
                <span>
                  {q.ten}
                  {!conHang(q) && " (hết hàng)"}
                </span>
                <span className="shrink-0 text-base font-medium">{dinhDangTien(q.giaBan)}</span>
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

      {/* items-start: dòng "Đã thêm vào giỏ" hiện dưới nút không kéo ô số lượng cao theo. */}
      <div ref={hangNut} className="mt-4 flex items-start gap-3">
        <div className="flex items-center rounded-full border border-stone-500 md:rounded-none">
          {/* aria-disabled thay cho disabled để không mất focus khi chạm giới hạn. */}
          <button type="button" aria-label="Giảm số lượng" aria-disabled={soLuong <= 1} onClick={() => doiSoLuong(-1)} className="h-11 w-11 aria-disabled:opacity-30 md:w-10">
            −
          </button>
          <span role="status" className="w-8 text-center">
            <span className="sr-only">Số lượng: </span>
            {soLuong}
          </span>
          <button type="button" aria-label="Tăng số lượng" aria-disabled={soLuong >= toiDa || hetHang} onClick={() => doiSoLuong(1)} className="h-11 w-11 aria-disabled:opacity-30 md:w-10">
            +
          </button>
        </div>
        <NutThemVaoGio
          dong={{ loai: "quy_cach", dacSan: dacSan.slug, quyCach: qc.slug, soLuong }}
          disabled={!nhanDon || hetHang}
          className="flex-1 rounded-full max-md:[&>button]:px-3 md:rounded-none"
        >
          {!nhanDon ? "Sắp mở bán" : hetHang ? "Hết hàng" : <span className="md:uppercase">Thêm vào giỏ</span>}
        </NutThemVaoGio>
      </div>

      <p className="mt-3 hidden text-sm text-stone-600 md:block">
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

      {/* Điện thoại: ba điều khách hay hỏi nhất, luôn hiện. */}
      <dl className="mt-5 divide-y divide-stone-200 border-y border-stone-200 text-sm md:hidden">
        {[
          { icon: MapPin, ten: "Xuất xứ", chu: dacSan.nhan.xuatXu },
          { icon: CalendarClock, ten: "Hạn sử dụng", chu: dacSan.nhan.hanSuDung },
          { icon: PackageCheck, ten: "Nhận hàng", chu: "Được kiểm hàng khi nhận" },
        ].map((d) => (
          <div key={d.ten} className="flex items-center gap-3 py-2.5">
            <dt className="flex w-32 shrink-0 items-center gap-3 text-stone-600">
              <d.icon aria-hidden className="size-4 shrink-0 text-bronze-dam" />
              {d.ten}
            </dt>
            <dd>{d.chu}</dd>
          </div>
        ))}
      </dl>

      <ThongTinThem
        muc={[
          { ma: "cau-chuyen", tieuDe: "Câu chuyện", noiDung: <p className="text-sm leading-relaxed">{dacSan.cauChuyen}</p> },
          {
            ma: "nhan",
            tieuDe: "Thông tin nhãn",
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

      {daCuonQuaNut && nhanDon && !hetHang && (
        <section
          aria-label="Mua nhanh"
          className="fixed inset-x-0 bottom-[calc(3.25rem+env(safe-area-inset-bottom))] z-20 flex items-center gap-3 border-t border-stone-300 bg-cream px-4 py-2 shadow-[0_-4px_12px_rgb(0_0_0/0.08)] md:hidden print:hidden"
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-stone-600">
              {qc.ten} × {soLuong}
            </p>
            <p className="font-medium">
              <Gia qc={qc} />
            </p>
          </div>
          <NutThemVaoGio
            dong={{ loai: "quy_cach", dacSan: dacSan.slug, quyCach: qc.slug, soLuong }}
            className="shrink-0 rounded-full"
          >
            Thêm vào giỏ
          </NutThemVaoGio>
        </section>
      )}
    </div>
  );
}

function Gia({ qc }: { qc: QuyCach }) {
  return (
    <>
      {dinhDangTien(qc.giaBan)}{" "}
      {qc.giaGoc && qc.giaGoc > qc.giaBan && (
        <s className="text-sm font-normal text-stone-600 md:text-base">
          <span className="sr-only">Giá gốc </span>
          {dinhDangTien(qc.giaGoc)}
        </s>
      )}
    </>
  );
}

/** true khi phần tử đã cuộn khuất lên trên khung nhìn (chưa cuộn tới thì vẫn false). */
function useDaCuonQua(ref: RefObject<HTMLElement | null>) {
  const [daQua, setDaQua] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    // 48px: header dính ở trên cùng che mất phần này.
    const quanSat = new IntersectionObserver(
      ([e]) => setDaQua(!e.isIntersecting && e.boundingClientRect.top < 48),
      { rootMargin: "-48px 0px 0px 0px" },
    );
    quanSat.observe(ref.current);
    return () => quanSat.disconnect();
  }, [ref]);
  return daQua;
}

type MucThongTin = { ma: string; tieuDe: string; noiDung: React.ReactNode };

/** Câu chuyện · Nhãn · Giao hàng: các mục xổ xuống, mở được nhiều mục cùng lúc, mục đầu mở sẵn. */
function ThongTinThem({ muc }: { muc: MucThongTin[] }) {
  return (
    <div className="mt-6 border-t border-stone-300">
      {muc.map((m, i) => (
        <details key={m.ma} open={i === 0} className="group border-b border-stone-300 py-4 max-md:py-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-heading text-lg [&::-webkit-details-marker]:hidden">
            {m.tieuDe}
            <ChevronDown aria-hidden className="size-5 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
          </summary>
          <div className="mt-3">{m.noiDung}</div>
        </details>
      ))}
    </div>
  );
}
