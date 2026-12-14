"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { datDonHang, layThongTinThanhToan, layXa } from "@/app/(cua-hang)/hanh-dong";
import { diaChiSchema, nguoiNhanSchema } from "@/lib/dat-don/dau-vao";
import { THONG_BAO_LOI_DONG } from "@/lib/dat-don/dong-gio";
import { THONG_BAO_LOI_MA } from "@/lib/tien/ma-giam-gia";
import type { XemLai } from "@/lib/dat-don/xem-lai";
import { dinhDangCanNang, dinhDangTien } from "@/lib/dinh-dang";
import { xoaGio } from "@/lib/gio/kho-gio";
import { cn } from "@/lib/utils";
import { Anh } from "./anh";
import { MoTheMoi } from "./mo-the-moi";
import { ThanhMienPhiShip, useXemGio } from "./noi-dung-gio";

type Tinh = { ma: string; ten: string };
type Buoc = 1 | 2 | 3 | 4;
const TEN_VUNG = { noi_tinh: "Nội tỉnh", noi_mien: "Nội miền", lien_mien: "Liên miền" } as const;
/** Điện thoại: 3 bước gộp từ 4 mục của máy tính. */
const BUOC_DIEN_THOAI: Record<Buoc, 1 | 2 | 3> = { 1: 1, 2: 2, 3: 2, 4: 3 };
const TIEU_DE = { 1: "Người nhận", 2: "Địa chỉ giao", 3: "Thanh toán", 4: "Xem lại & đặt hàng" } as const;
const TIEU_DE_DT = { 1: "Ai nhận quà?", 2: "Giao tới đâu, trả thế nào?", 3: "Kiểm tra lần cuối" } as const;

const loiTheoTruong = (issues: { path: PropertyKey[]; message: string }[]) => {
  const loi: Record<string, string> = {};
  for (const i of issues) loi[i.path.join(".")] ??= i.message;
  return loi;
};

/**
 * Trang thanh toán (mục 11.2). Máy tính: 4 mục mở lần lượt + cột tóm tắt dính.
 * Điện thoại: 3 bước (Người nhận → Địa chỉ + thanh toán + tổng → Xem lại), nút "Tiếp" dính đáy.
 */
export function FormThanhToan({
  danhSachTinh,
  nguongMienPhi,
  coVietQr,
  hanThanhToanGio,
}: {
  danhSachTinh: Tinh[];
  nguongMienPhi: number | null;
  /** Cửa hàng đã cấu hình tài khoản nhận tiền. */
  coVietQr: boolean;
  hanThanhToanGio: number;
}) {
  const router = useRouter();
  const [buoc, setBuoc] = useState<Buoc>(1);
  const [nguoiNhan, setNguoiNhan] = useState({ hoTen: "", sdt: "", email: "" });
  const [diaChi, setDiaChi] = useState({ tinhMa: "", xaMa: "", diaChiChiTiet: "", ghiChu: "" });
  const [dongY, setDongY] = useState({ dieuKhoan: false, duLieu: false, khuyenMai: false });
  const [phuongThuc, setPhuongThuc] = useState<"cod" | "vietqr">("cod");
  const [maApDung, setMaApDung] = useState<string | null>(null);
  const [lanTinh, setLanTinh] = useState(0);
  // Đã đăng nhập: tự điền (mục 8). Lấy bằng server action để trang vẫn prerender được.
  const [taiKhoan, setTaiKhoan] = useState<Awaited<ReturnType<typeof layThongTinThanhToan>>>(null);
  const [diaChiChon, setDiaChiChon] = useState<number | "moi">("moi");
  const [luuVaoSo, setLuuVaoSo] = useState(true);
  const [tenXaBanDau, setTenXaBanDau] = useState("");

  useEffect(() => {
    let con = true;
    layThongTinThanhToan().then((tk) => {
      if (!con || !tk) return;
      setTaiKhoan(tk);
      setNguoiNhan((n) => ({ hoTen: n.hoTen || tk.hoTen, sdt: n.sdt || tk.sdt, email: tk.email }));
      const macDinh = tk.soDiaChi.find((x) => x.macDinh) ?? tk.soDiaChi[0];
      if (macDinh) chonTuSo(macDinh);
    });
    return () => {
      con = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy một lần khi mở trang
  }, []);

  function chonTuSo(dc: NonNullable<typeof taiKhoan>["soDiaChi"][number]) {
    setDiaChiChon(dc.id);
    setTenXaBanDau(dc.xaTen);
    setDiaChi((d) => ({ ...d, tinhMa: dc.tinhMa, xaMa: dc.xaMa, diaChiChiTiet: dc.diaChiChiTiet }));
    setNguoiNhan((n) => ({ ...n, hoTen: dc.nguoiNhan, sdt: dc.sdt }));
  }
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [thongBao, setThongBao] = useState<string[]>([]);
  const [dongCua, setDongCua] = useState<string | null>(null);
  const [dangDat, batDauDat] = useTransition();
  // Một khoá cho cả lần thanh toán này: bấm hai lần hay gửi lại cũng chỉ tạo một đơn.
  // Tạo ở lần bấm đầu (không tạo lúc render vì trang được prerender).
  const maYeuCau = useRef<string | null>(null);
  const { gio, xemLai } = useXemGio(diaChi.tinhMa || null, maApDung ?? undefined, nguoiNhan.sdt || undefined, lanTinh);

  // Truy cập (WCAG 2.4.3): đổi bước thì đưa focus tới tiêu đề bước mới, không để rơi về <body>
  // (nội dung bước cũ bị ẩn khi đang giữ focus). Máy tính: nút tiêu đề mục; điện thoại: <h1>.
  const goc = useRef<HTMLDivElement>(null);
  const idLyDoKhoa = useId();
  const tieuDeDtRef = useRef<HTMLHeadingElement>(null);
  const nutMuc = useRef<Partial<Record<Buoc, HTMLButtonElement | null>>>({});
  const buocTruoc = useRef(buoc);
  const tieuDeTrang = useRef<string | null>(null);
  useEffect(() => {
    // So với bước trước (không dùng cờ "lần đầu") để effect chạy hai lần ở Strict Mode không tự focus khi mở trang.
    if (buocTruoc.current === buoc) return;
    buocTruoc.current = buoc;
    tieuDeTrang.current ??= document.title;
    const mayTinh = window.matchMedia("(min-width: 768px)").matches;
    const tenBuoc = mayTinh ? TIEU_DE[buoc] : TIEU_DE_DT[BUOC_DIEN_THOAI[buoc]];
    document.title = `${tenBuoc} · ${tieuDeTrang.current}`;
    if (mayTinh) {
      nutMuc.current[buoc]?.focus();
    } else {
      window.scrollTo(0, 0);
      tieuDeDtRef.current?.focus({ preventScroll: true });
    }
  }, [buoc]);

  // Vừa báo lỗi (baoLoi): focus ô lỗi đầu tiên (WCAG 3.3.1). Chạy sau effect đổi bước nên thắng khi cả hai
  // cùng xảy ra. Gỡ bớt lỗi (tick lại một ô) thì không chuyển focus.
  const canFocusLoi = useRef(false);
  function baoLoi(l: Record<string, string>) {
    canFocusLoi.current = true;
    setLoi(l);
  }
  useEffect(() => {
    if (!canFocusLoi.current) return;
    canFocusLoi.current = false;
    goc.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [loi]);

  const ktNguoiNhan = nguoiNhanSchema.safeParse(nguoiNhan);
  const ktDiaChi = diaChiSchema.safeParse(diaChi);
  const tien = xemLai?.tien?.ok ? xemLai.tien : null;
  const quaCan = xemLai?.tien && !xemLai.tien.ok && xemLai.tien.loi === "qua_can";
  const xongBuoc = { 1: ktNguoiNhan.success, 2: ktDiaChi.success && !!tien, 3: true, 4: false };

  function tiep(tu: Buoc) {
    if (tu === 1 && !ktNguoiNhan.success) return baoLoi(loiTheoTruong(ktNguoiNhan.error.issues));
    if (tu === 2 && !ktDiaChi.success) return baoLoi(loiTheoTruong(ktDiaChi.error.issues));
    setLoi({});
    setBuoc((Math.min(4, tu + 1) as Buoc));
  }

  function datHang() {
    if (!xemLai || !tien) return;
    setThongBao([]);
    maYeuCau.current ??= crypto.randomUUID();
    const khoa = maYeuCau.current;
    batDauDat(async () => {
      const kq = await datDonHang({
        maYeuCau: khoa,
        gio,
        nguoiNhan,
        diaChi: { ...diaChi, ghiChu: diaChi.ghiChu || undefined },
        phuongThuc,
        maGiamGia: maApDung ?? undefined,
        luuVaoSo: taiKhoan !== null && diaChiChon === "moi" && luuVaoSo,
        dongY: dongY as { dieuKhoan: true; duLieu: true; khuyenMai: boolean },
        daThay: {
          tongTien: tien.tongTien,
          dong: xemLai.dong.map(({ khoa, donGia, soLuong }) => ({ khoa, donGia, soLuong })),
        },
      });
      if (kq.ok) {
        xoaGio();
        router.push(`/don-hang/${kq.token}`);
        return;
      }
      if (kq.loi === "du_lieu") {
        baoLoi(Object.fromEntries(Object.entries(kq.truong).map(([k, v]) => [k.replace(/^(nguoiNhan|diaChi)\./, ""), v])));
        const truong = Object.keys(kq.truong)[0] ?? "";
        setBuoc(truong.startsWith("nguoiNhan") ? 1 : truong.startsWith("diaChi") ? 2 : 4);
      } else if (kq.loi === "tat_nhan_don") {
        setDongCua(kq.thongBao);
      } else if (kq.loi === "gioi_han") {
        // Chống đơn ảo: ở lại bước Xem lại, hiện lý do; không cần tính lại.
        setThongBao([kq.thongBao]);
      } else {
        // Có thay đổi so với lúc xem lại: ở lại bước Xem lại, tính lại tóm tắt với số liệu mới.
        setThongBao(kq.thongBao);
        setLanTinh((n) => n + 1);
        router.refresh();
      }
    });
  }

  if (gio.length === 0) {
    return (
      <div className="mx-auto max-w-xl p-10 text-center">
        <p>Giỏ đang trống.</p>
        <Link href="/hop-qua" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-son-mai px-6 text-[#f1e3c6] hover:bg-son-mai/90">
          Xem hộp quà
        </Link>
      </div>
    );
  }

  const buocDt = BUOC_DIEN_THOAI[buoc];
  const tieuDe = TIEU_DE;
  const tieuDeDt = TIEU_DE_DT;
  // Chặn hẳn (không đặt được dù đã đồng ý) và chưa đồng ý: cả hai làm nút trông bị khoá (aria-disabled),
  // nhưng nút vẫn nhận focus để người dùng bàn phím biết lý do (WCAG 3.3.2).
  const chanDat = !tien || dangDat || (xemLai?.loi.length ?? 0) > 0;
  const chuaDongY = !dongY.dieuKhoan || !dongY.duLieu;
  const lyDoKhoa = dangDat
    ? null
    : (xemLai?.loi.length ?? 0) > 0
      ? "Chưa đặt được: giỏ có món cần sửa (xem thông báo ở đầu trang)."
      : !tien
        ? "Đang tính tiền đơn, vui lòng chờ."
        : chuaDongY
          ? "Cần tick hai ô đồng ý bắt buộc ở trên trước khi đặt hàng."
          : null;

  function bamDatHang() {
    if (chanDat) return; // gồm cả lúc đang gửi: không bấm hai lần
    if (chuaDongY) {
      const thieu: Record<string, string> = {};
      if (!dongY.dieuKhoan) thieu["dongY.dieuKhoan"] = "Vui lòng đồng ý Điều khoản giao dịch chung và Chính sách đổi trả.";
      if (!dongY.duLieu) thieu["dongY.duLieu"] = "Vui lòng đồng ý cho Cửa hàng xử lý dữ liệu cá nhân để giao đơn.";
      baoLoi(thieu);
      return;
    }
    datHang();
  }

  /** Tick một đồng ý thì gỡ lỗi của chính ô đó. */
  function doiDongY(k: keyof typeof dongY, v: boolean) {
    setDongY({ ...dongY, [k]: v });
    // Gỡ lỗi không chuyển focus (setLoi trực tiếp, không qua baoLoi).
    if (v && loi[`dongY.${k}`]) setLoi(Object.fromEntries(Object.entries(loi).filter(([t]) => t !== `dongY.${k}`)));
  }

  const muc = (k: Buoc, noiDung: React.ReactNode) => {
    const mo = buoc === k;
    // Điện thoại: chỉ hiện các mục thuộc bước hiện tại, không có tiêu đề mục.
    const hienDt = BUOC_DIEN_THOAI[k] === buocDt;
    // Bước phía sau chỉ mở khi mọi bước trước đã xong (bước 3 luôn "xong", nên chỉ xét bước liền trước
    // thì bước 4 Xem lại mở ngay từ đầu, khi chưa có người nhận hay địa chỉ).
    const khoa = k > buoc && !([1, 2, 3] as const).every((t) => t >= k || xongBuoc[t]);
    return (
      <section className={cn("md:border-b md:border-stone-300", !hienDt && "hidden md:block")}>
        <h2 className="hidden md:block">
          <button
            ref={(el) => {
              nutMuc.current[k] = el;
            }}
            type="button"
            aria-expanded={mo}
            // aria-disabled thay disabled: bước chưa tới vẫn nhận focus để người dùng bàn phím biết các bước phía sau.
            aria-disabled={khoa || undefined}
            onClick={() => !khoa && setBuoc(k)}
            className="flex w-full justify-between py-5 text-left aria-disabled:cursor-default aria-disabled:text-stone-500"
          >
            <span className="font-heading text-2xl">
              {k}. {tieuDe[k]}
            </span>
            {k < buoc && xongBuoc[k] && <span className="text-sm text-emerald-700">✓ Xong</span>}
          </button>
        </h2>
        <div className={cn("space-y-4 pb-6", !mo && "md:hidden", !hienDt && "hidden")}>{noiDung}</div>
      </section>
    );
  };

  const nutTiep = (k: Buoc, chu = "Tiếp tục") => (
    <button type="button" onClick={() => tiep(k)} className="hidden bg-son-mai px-6 py-2.5 text-[#f1e3c6] md:inline-block">
      {chu}
    </button>
  );

  return (
    <div ref={goc} className="mx-auto grid max-w-6xl gap-12 px-4 pt-4 pb-28 md:grid-cols-[1fr_380px] md:py-10">
      <div>
        {/* Điện thoại: thanh tiến độ + nút ✕ về giỏ. */}
        <div className="md:hidden">
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1" aria-hidden>
              {[1, 2, 3].map((k) => (
                <div key={k} className={cn("h-1 flex-1 rounded", k <= buocDt ? "bg-gold" : "bg-stone-200")} />
              ))}
            </div>
            {/* Vùng bấm 44px (WCAG 2.5.8). */}
            <Link href="/gio-hang" aria-label="Về giỏ hàng" className="-mr-3 inline-flex size-11 items-center justify-center text-lg">
              ✕
            </Link>
          </div>
          <p className="mt-2 text-xs text-stone-600">Bước {buocDt}/3</p>
          <h1 ref={tieuDeDtRef} tabIndex={-1} className="mt-2 mb-4 font-heading text-2xl">
            {tieuDeDt[buocDt]}
          </h1>
        </div>
        <h1 className="mb-4 hidden font-heading text-4xl md:block">Thanh toán</h1>

        {xemLai && xemLai.loi.length > 0 && (
          <div role="alert" className="mb-4 border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {xemLai.loi.map((l) => (
              <p key={l.khoa}>{THONG_BAO_LOI_DONG[l.loai](l)}</p>
            ))}
            <Link href="/gio-hang" className="mt-2 inline-block underline">
              Sửa giỏ hàng
            </Link>
          </div>
        )}

        {muc(
          1,
          <>
            <O nhan="Họ tên" loi={loi.hoTen} batBuoc>
              {(a) => <input {...a} autoComplete="name" value={nguoiNhan.hoTen} onChange={(e) => setNguoiNhan({ ...nguoiNhan, hoTen: e.target.value })} className="o-nhap" />}
            </O>
            <O nhan="Số điện thoại" loi={loi.sdt} batBuoc>
              {(a) => <input {...a} type="tel" inputMode="tel" autoComplete="tel" value={nguoiNhan.sdt} onChange={(e) => setNguoiNhan({ ...nguoiNhan, sdt: e.target.value })} className="o-nhap" />}
            </O>
            <O nhan="Email (nhận xác nhận đơn)" loi={loi.email} batBuoc>
              {(a) => (
                <input
                  {...a}
                  type="email"
                  autoComplete="email"
                  readOnly={taiKhoan !== null}
                  value={nguoiNhan.email}
                  onChange={(e) => setNguoiNhan({ ...nguoiNhan, email: e.target.value })}
                  className="o-nhap read-only:bg-stone-100"
                />
              )}
            </O>
            {taiKhoan ? (
              <p className="text-xs text-stone-600">Email của đơn là email tài khoản của bạn.</p>
            ) : (
              <p className="text-xs text-stone-600">
                Không cần tài khoản. Đã có tài khoản?{" "}
                <Link href="/tai-khoan/dang-nhap?tiep=/thanh-toan" className="underline">
                  Đăng nhập để tự điền
                </Link>
              </p>
            )}
            {nutTiep(1)}
          </>,
        )}

        {muc(
          2,
          <>
            {taiKhoan && taiKhoan.soDiaChi.length > 0 && (
              <fieldset className="space-y-2">
                <legend className="mb-1 text-sm">Chọn từ sổ địa chỉ</legend>
                {taiKhoan.soDiaChi.map((dc) => (
                  <label key={dc.id} className={cn("flex items-start gap-3 border p-3 text-sm", diaChiChon === dc.id ? "border-son-mai" : "border-stone-500")}>
                    <input type="radio" name="so-dia-chi" checked={diaChiChon === dc.id} onChange={() => chonTuSo(dc)} className="mt-1" />
                    <span>
                      {dc.nguoiNhan} · {dc.sdt}
                      <span className="block text-stone-600">
                        {dc.diaChiChiTiet}, {dc.xaTen}, {dc.tinhTen}
                      </span>
                    </span>
                  </label>
                ))}
                <label className={cn("flex items-center gap-3 border p-3 text-sm", diaChiChon === "moi" ? "border-son-mai" : "border-stone-500")}>
                  <input
                    type="radio"
                    name="so-dia-chi"
                    checked={diaChiChon === "moi"}
                    onChange={() => {
                      setDiaChiChon("moi");
                      setTenXaBanDau("");
                      setDiaChi((d) => ({ ...d, tinhMa: "", xaMa: "", diaChiChiTiet: "" }));
                    }}
                  />
                  Địa chỉ khác
                </label>
              </fieldset>
            )}
            {/* Chọn từ sổ thì ẩn các ô, trừ khi địa chỉ đó có lỗi: hiện ra để thấy và sửa được (ô lỗi mới nhận focus). */}
            <div className={cn("space-y-4", taiKhoan && diaChiChon !== "moi" && !(loi.tinhMa || loi.xaMa || loi.diaChiChiTiet) && "hidden")}>
            <O nhan="Tỉnh/Thành" loi={loi.tinhMa} batBuoc>
              {(a) => (
                <select
                  {...a}
                  autoComplete="address-level1"
                  value={diaChi.tinhMa}
                  onChange={(e) => setDiaChi({ ...diaChi, tinhMa: e.target.value, xaMa: "" })}
                  className="o-nhap"
                >
                  <option value="">Chọn Tỉnh/Thành</option>
                  {danhSachTinh.map((t) => (
                    <option key={t.ma} value={t.ma}>
                      {t.ten}
                    </option>
                  ))}
                </select>
              )}
            </O>
            <OXa key={`${diaChi.tinhMa}|${tenXaBanDau}`} tenBanDau={tenXaBanDau} tinhMa={diaChi.tinhMa} xaMa={diaChi.xaMa} loi={loi.xaMa} onChon={(xaMa) => setDiaChi((d) => ({ ...d, xaMa }))} />
            <O nhan="Số nhà, tên đường" loi={loi.diaChiChiTiet} batBuoc>
              {(a) => <input {...a} autoComplete="address-line1" value={diaChi.diaChiChiTiet} onChange={(e) => setDiaChi({ ...diaChi, diaChiChiTiet: e.target.value })} className="o-nhap" />}
            </O>
            {taiKhoan && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={luuVaoSo} onChange={(e) => setLuuVaoSo(e.target.checked)} />
                Lưu vào sổ địa chỉ
              </label>
            )}
            </div>
            <O nhan="Ghi chú (không bắt buộc)">
              {(a) => <textarea {...a} rows={2} value={diaChi.ghiChu} onChange={(e) => setDiaChi({ ...diaChi, ghiChu: e.target.value })} className="o-nhap" />}
            </O>
            {quaCan && (
              <p role="alert" className="text-sm text-red-700">
                Đơn vượt giới hạn cân nặng giao hàng. Vui lòng bớt hàng hoặc liên hệ cửa hàng.
              </p>
            )}
            {nutTiep(2)}
          </>,
        )}

        {muc(
          3,
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-medium md:sr-only">Hình thức thanh toán</legend>
              <div className="space-y-2">
                <label className={cn("flex items-start gap-3 border p-3", phuongThuc === "cod" ? "border-son-mai" : "border-stone-500")}>
                  <input type="radio" name="phuong-thuc" checked={phuongThuc === "cod"} onChange={() => setPhuongThuc("cod")} className="mt-1" />
                  <span>
                    Thanh toán khi nhận hàng (COD)
                    <span className="block text-xs text-stone-600">Không thu phụ phí.</span>
                  </span>
                </label>
                {coVietQr && (
                  <label className={cn("flex items-start gap-3 border p-3", phuongThuc === "vietqr" ? "border-son-mai" : "border-stone-500")}>
                    <input type="radio" name="phuong-thuc" checked={phuongThuc === "vietqr"} onChange={() => setPhuongThuc("vietqr")} className="mt-1" />
                    <span>
                      Chuyển khoản VietQR
                      <span className="block text-xs text-stone-600">
                        Quét mã QR sau khi đặt. Chuyển trong {hanThanhToanGio} giờ, quá hạn đơn sẽ tự huỷ. Đơn được xác nhận tự động khi tiền về.
                      </span>
                    </span>
                  </label>
                )}
              </div>
            </fieldset>
            <div className="md:hidden">
              <TomTatTien xemLai={xemLai} nguongMienPhi={nguongMienPhi} maApDung={maApDung} onDoiMa={setMaApDung} />
            </div>
            {nutTiep(3, "Xem lại đơn")}
          </>,
        )}

        {muc(
          4,
          <>
            {dongCua && (
              <div role="alert" className="border border-amber-300 bg-amber-50 p-3 text-sm">
                <p className="font-medium">{dongCua}</p>
                <p className="mt-1">Cửa hàng tạm thời chưa nhận đơn. Giỏ hàng của bạn vẫn được giữ.</p>
              </div>
            )}
            {thongBao.length > 0 && (
              <div role="alert" className="border border-amber-300 bg-amber-50 p-3 text-sm">
                <p className="font-medium">Đơn chưa được đặt vì có thay đổi:</p>
                <ul className="mt-1 list-disc pl-5">
                  {thongBao.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <p className="mt-1">Vui lòng xem lại số liệu mới rồi đặt lại.</p>
              </div>
            )}
            <dl className="grid grid-cols-[120px_1fr] gap-y-1 text-sm">
              <dt className="text-stone-600">Người nhận</dt>
              <dd>
                {nguoiNhan.hoTen} · {nguoiNhan.sdt}
              </dd>
              <dt className="text-stone-600">Email</dt>
              <dd>{nguoiNhan.email}</dd>
              <dt className="text-stone-600">Địa chỉ</dt>
              <dd>
                {diaChi.diaChiChiTiet}, {danhSachTinh.find((t) => t.ma === diaChi.tinhMa)?.ten}
              </dd>
              <dt className="text-stone-600">Thanh toán</dt>
              <dd>{phuongThuc === "cod" ? "COD" : "Chuyển khoản VietQR"}</dd>
            </dl>
            <div className="md:hidden">
              <TomTatTien xemLai={xemLai} nguongMienPhi={nguongMienPhi} maApDung={maApDung} onDoiMa={setMaApDung} />
            </div>
            <fieldset className="space-y-3 text-sm">
              <legend className="sr-only">Đồng ý</legend>
              <OTick checked={dongY.dieuKhoan} onChange={(v) => doiDongY("dieuKhoan", v)} loi={loi["dongY.dieuKhoan"]}>
                Tôi đồng ý với{" "}
                <Link href="/chinh-sach/dieu-khoan" target="_blank" className="underline">
                  Điều khoản giao dịch chung<MoTheMoi />
                </Link>{" "}
                và{" "}
                <Link href="/chinh-sach/doi-tra" target="_blank" className="underline">
                  Chính sách đổi trả<MoTheMoi />
                </Link>
                .
              </OTick>
              <OTick checked={dongY.duLieu} onChange={(v) => doiDongY("duLieu", v)} loi={loi["dongY.duLieu"]}>
                Tôi đồng ý cho Cửa hàng xử lý dữ liệu cá nhân để giao đơn này, theo{" "}
                <Link href="/chinh-sach/bao-mat" target="_blank" className="underline">
                  Chính sách bảo mật<MoTheMoi />
                </Link>
                . Thông tin giao hàng được chia sẻ cho đơn vị vận chuyển và các bên cung cấp dịch vụ nêu trong chính sách.
              </OTick>
              <OTick checked={dongY.khuyenMai} onChange={(v) => doiDongY("khuyenMai", v)}>
                Nhận email khuyến mãi (không bắt buộc).
              </OTick>
            </fieldset>
            {/* aria-disabled thay disabled: nút vẫn nhận focus; bấm khi chưa đồng ý thì báo lỗi ở ô cần tick (WCAG 3.3.2).
                Lý do nút đang khoá gắn bằng aria-describedby. */}
            <button
              type="button"
              onClick={bamDatHang}
              aria-disabled={chanDat || chuaDongY}
              aria-describedby={lyDoKhoa ? idLyDoKhoa : undefined}
              className="w-full bg-son-mai py-3 tracking-wide text-[#f1e3c6] aria-disabled:bg-stone-300 aria-disabled:text-stone-800 md:w-auto md:px-10"
            >
              {dangDat ? "Đang đặt hàng…" : `Đặt hàng · ${tien ? dinhDangTien(tien.tongTien) : "…"}`}
            </button>
            {lyDoKhoa && (
              <p id={idLyDoKhoa} className="text-sm text-stone-600">
                {lyDoKhoa}
              </p>
            )}
            {/* Có sẵn trong DOM, chỉ đổi chữ: trình đọc màn hình báo đang gửi đơn (chữ trên nút đổi thì không được đọc). */}
            <p role="status" className="sr-only">
              {dangDat ? "Đang đặt hàng…" : ""}
            </p>
          </>,
        )}
      </div>

      <aside className="hidden h-fit space-y-4 bg-cream-deep p-6 md:sticky md:top-20 md:block">
        <h2 className="font-heading text-xl">Tóm tắt</h2>
        {xemLai?.dong.map((d) => (
          <div key={d.khoa} className="flex gap-3 text-sm">
            <Anh src={d.anh.url} alt="" co="nho" className="h-14 w-12 shrink-0" />
            <div className="flex-1">
              {d.ten}
              <p className="text-xs text-stone-600">
                {d.tenQuyCach ? `${d.tenQuyCach} × ` : "× "}
                {d.soLuong}
              </p>
            </div>
            {dinhDangTien(d.donGia * d.soLuong)}
          </div>
        ))}
        <TomTatTien xemLai={xemLai} nguongMienPhi={nguongMienPhi} maApDung={maApDung} onDoiMa={setMaApDung} />
      </aside>

      {/* Điện thoại: nút "Tiếp" dính đáy, luôn trông bấm được: bấm khi còn thiếu thì báo lỗi ở ô cần sửa
          (không khoá sẵn nút, khách sẽ không biết thiếu gì). Chỉ xám khi đang chờ server tính phí ship. */}
      {buocDt < 3 && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-stone-200 bg-cream px-4 py-3 md:hidden">
          {buocDt > 1 && (
            <button type="button" onClick={() => setBuoc(1)} aria-label="Quay lại" className="rounded-full border border-stone-400 px-5">
              ‹
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (buocDt === 1) return tiep(1);
              if (ktDiaChi.success && !tien) return; // đang chờ tính phí ship: chưa làm gì (nút aria-disabled)
              return ktDiaChi.success ? setBuoc(4) : tiep(2);
            }}
            aria-disabled={buocDt === 2 && ktDiaChi.success && !tien ? true : undefined}
            className="min-h-11 flex-1 rounded-full bg-son-mai py-3 text-[#f1e3c6] aria-disabled:bg-stone-300 aria-disabled:text-stone-800"
          >
            {buocDt === 1 ? "Tiếp: Giao hàng" : ktDiaChi.success && !tien ? "Đang tính phí ship…" : "Tiếp: Xem lại"}
          </button>
        </div>
      )}
      {buocDt === 3 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-cream px-4 py-3 md:hidden">
          {/* Vùng bấm cao 44px (WCAG 2.5.8). */}
          <button type="button" onClick={() => setBuoc(2)} className="-ml-2 inline-flex min-h-11 items-center px-2 text-sm underline">
            ‹ Quay lại
          </button>
        </div>
      )}
    </div>
  );
}

function TomTatTien({
  xemLai,
  nguongMienPhi,
  maApDung,
  onDoiMa,
}: {
  xemLai: XemLai | null;
  nguongMienPhi: number | null;
  maApDung: string | null;
  onDoiMa: (ma: string | null) => void;
}) {
  const tien = xemLai?.tien?.ok ? xemLai.tien : null;
  // Đọc tổng tiền khi nó đổi (đổi tỉnh, áp mã…): vùng này luôn có trong DOM, chỉ đổi chữ (WCAG 4.1.3).
  const tongKet = tien ? `Số tiền cần trả: ${dinhDangTien(tien.tongTien)}, vận chuyển ${tien.phiShip === 0 ? "không mất tiền" : dinhDangTien(tien.phiShip)}.` : "";
  const vungDoc = (
    <p role="status" className="sr-only">
      {tongKet}
    </p>
  );
  if (!xemLai)
    return (
      <div className="text-sm">
        {vungDoc}
        <p className="text-stone-600">Đang tính…</p>
      </div>
    );
  const loiMa = xemLai.tien && !xemLai.tien.ok && xemLai.tien.loi === "ma_giam_gia" ? THONG_BAO_LOI_MA[xemLai.tien.lyDo] : null;
  return (
    <div className="space-y-3 text-sm">
      {vungDoc}
      <OMaGiamGia maApDung={maApDung} loi={loiMa} onDoiMa={onDoiMa} />
      {xemLai.matMienPhiShip && tien && (
        <p role="status" className="border border-amber-300 bg-amber-50 p-2 text-xs">
          Lưu ý: sau khi áp mã, tiền hàng dưới ngưỡng miễn phí ship nên đơn có phí ship {dinhDangTien(tien.phiShip)}.
        </p>
      )}
      <ThanhMienPhiShip tienHang={tien ? tien.tienHang - tien.tienGiam : xemLai.tienHang} nguong={nguongMienPhi} />
      <dl className="space-y-1">
        <div className="flex justify-between">
          <dt>Tiền hàng</dt>
          <dd>{dinhDangTien(xemLai.tienHang)}</dd>
        </div>
        {tien && tien.tienGiam > 0 && (
          <div className="flex justify-between">
            <dt>Giảm giá{maApDung ? ` (${maApDung.toUpperCase()})` : ""}</dt>
            <dd>-{dinhDangTien(tien.tienGiam)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt>
            Phí ship
            {tien && (
              <span className="block text-xs text-stone-600">
                {TEN_VUNG[tien.vungGiao]} · {dinhDangCanNang(tien.canNangTinhPhiGram)}
              </span>
            )}
          </dt>
          <dd>{tien ? (tien.phiShip === 0 ? "Miễn phí" : dinhDangTien(tien.phiShip)) : "Chọn tỉnh để tính"}</dd>
        </div>
        <div className="flex justify-between border-t border-stone-300 pt-2 text-base font-semibold">
          <dt>Tổng</dt>
          <dd>{tien ? dinhDangTien(tien.tongTien) : "—"}</dd>
        </div>
      </dl>
      <p className="text-xs text-stone-600">Giá đã gồm thuế.</p>
    </div>
  );
}

/** Thuộc tính truy cập O gắn cho ô nhập: trải `{...a}` vào input/select. */
type ThuocTinhO = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
};

/**
 * Một ô nhập có nhãn; lỗi gắn bằng aria-describedby + aria-invalid. Không dùng role="alert": báo lỗi thì
 * focus chuyển tới ô lỗi đầu tiên và lỗi được đọc cùng ô (alert nữa thì bị đọc hai lần).
 * `batBuoc`: aria-required (không thêm chữ vào nhãn để giữ nguyên tên truy cập của ô).
 */
function O({
  nhan,
  loi,
  batBuoc = false,
  moTaThem,
  children,
}: {
  nhan: string;
  loi?: string;
  batBuoc?: boolean;
  /** id của phần mô tả khác (ví dụ gợi ý), nối vào aria-describedby. */
  moTaThem?: string;
  children: (a: ThuocTinhO) => React.ReactNode;
}) {
  const id = useId();
  const moTa = [loi ? `${id}-loi` : null, moTaThem].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm">
        {nhan}
      </label>
      {children({
        id,
        "aria-describedby": moTa,
        ...(loi ? { "aria-invalid": true as const } : {}),
        ...(batBuoc ? { "aria-required": true as const } : {}),
      })}
      {loi && (
        <p id={`${id}-loi`} className="mt-1 text-sm text-red-700">
          {loi}
        </p>
      )}
    </div>
  );
}

function OTick({ checked, onChange, loi, children }: { checked: boolean; onChange: (v: boolean) => void; loi?: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <div>
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={loi ? true : undefined}
          aria-describedby={loi ? `${id}-loi` : undefined}
          className="mt-1 size-4 shrink-0"
        />
        <span>{children}</span>
      </label>
      {loi && (
        <p id={`${id}-loi`} className="mt-1 text-red-700">
          {loi}
        </p>
      )}
    </div>
  );
}

/** Phường/Xã: chỉ mở sau khi chọn tỉnh; tìm kiếm bằng datalist gốc (dùng được bàn phím, trình đọc màn hình). */
function OXa({
  tinhMa,
  xaMa,
  loi,
  onChon,
  tenBanDau = "",
}: {
  tinhMa: string;
  xaMa: string;
  loi?: string;
  onChon: (ma: string) => void;
  tenBanDau?: string;
}) {
  const [ds, setDs] = useState<{ ma: string; ten: string }[]>([]);
  const [chu, setChu] = useState(tenBanDau);
  const idDs = useId();

  // Đổi tỉnh thì ô này được dựng lại (key), nên chỉ cần tải danh sách.
  useEffect(() => {
    if (!tinhMa) return;
    let conHieuLuc = true;
    layXa(tinhMa).then((x) => conHieuLuc && setDs(x));
    return () => {
      conHieuLuc = false;
    };
  }, [tinhMa]);

  return (
    <O nhan="Phường/Xã" loi={loi} batBuoc moTaThem={`${idDs}-goi-y`}>
      {(a) => (
        <>
          <input
            {...a}
            list={idDs}
            disabled={!tinhMa}
            placeholder={tinhMa ? "Gõ để tìm Phường/Xã" : "Chọn Tỉnh/Thành trước"}
            value={chu}
            onChange={(e) => {
              setChu(e.target.value);
              onChon(ds.find((x) => x.ten === e.target.value)?.ma ?? "");
            }}
            className="o-nhap disabled:bg-stone-100"
            autoComplete="off"
          />
          <datalist id={idDs}>
            {ds.map((x) => (
              <option key={x.ma} value={x.ten} />
            ))}
          </datalist>
          {/* Luôn có trong DOM (chỉ đổi chữ) để trình đọc màn hình đọc khi gợi ý xuất hiện (WCAG 4.1.3). */}
          <p id={`${idDs}-goi-y`} aria-live="polite" className="mt-1 text-xs text-stone-600">
            {chu && !xaMa ? "Chọn một Phường/Xã trong danh sách gợi ý." : ""}
          </p>
        </>
      )}
    </O>
  );
}

/** Ô Mã giảm giá (mục 4.3, 11.2): mỗi đơn tối đa 1 mã; lỗi nêu lý do cụ thể. */
function OMaGiamGia({ maApDung, loi, onDoiMa }: { maApDung: string | null; loi: string | null; onDoiMa: (ma: string | null) => void }) {
  const [nhap, setNhap] = useState("");
  const [daBoMa, setDaBoMa] = useState(false);
  const id = useId();
  const nutBo = useRef<HTMLButtonElement>(null);
  const oNhap = useRef<HTMLInputElement>(null);
  // Ô nhập và khung "đã áp dụng" thay chỗ cho nhau: chuyển focus sang phần mới hiện (WCAG 2.4.3).
  // So với giá trị trước để effect chạy hai lần ở Strict Mode không tự focus khi mở trang.
  const maTruoc = useRef(maApDung);
  useEffect(() => {
    if (maTruoc.current === maApDung) return;
    const vuaBo = maTruoc.current !== null && maApDung === null;
    maTruoc.current = maApDung;
    // Chỉ một bản của ô này đang hiện (bản trong cột tóm tắt hoặc bản điện thoại); focus() vào phần tử bị ẩn không có tác dụng.
    if (vuaBo) oNhap.current?.focus();
    else nutBo.current?.focus();
  }, [maApDung]);

  // Vùng đọc cố định (chỉ đổi chữ) để trình đọc màn hình đọc kết quả; lỗi mã đọc bằng role="alert" bên dưới.
  const thongBao = maApDung && !loi ? `Mã ${maApDung.toUpperCase()} đã được áp dụng.` : !maApDung && daBoMa ? "Đã gỡ mã khỏi đơn." : "";
  return (
    <div>
      <p role="status" className="sr-only">
        {thongBao}
      </p>
      {maApDung ? (
        <div className={cn("flex items-center justify-between gap-2 border p-2", loi ? "border-red-300 bg-red-50" : "border-emerald-300 bg-emerald-50")}>
          {loi ? (
            <p role="alert" className="text-xs">
              {loi}
            </p>
          ) : (
            <p className="text-xs">
              Đã áp dụng mã <strong>{maApDung.toUpperCase()}</strong>
            </p>
          )}
          <button
            ref={nutBo}
            type="button"
            onClick={() => {
              setDaBoMa(true);
              onDoiMa(null);
            }}
            className="-my-2 min-h-11 shrink-0 px-2 text-xs underline"
          >
            Bỏ mã
          </button>
        </div>
      ) : (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (nhap.trim()) {
              setDaBoMa(false);
              onDoiMa(nhap.trim());
            }
          }}
        >
          <label htmlFor={id} className="w-full text-sm">
            Mã giảm giá
          </label>
          {/* Chữ 16px trên điện thoại (iPhone không tự phóng to), cao 44px. */}
          <input ref={oNhap} id={id} value={nhap} onChange={(e) => setNhap(e.target.value)} autoComplete="off" autoCapitalize="characters" className="o-nhap min-h-11 flex-1 text-base uppercase md:text-sm" />
          <button type="submit" className="min-h-11 shrink-0 border border-son-mai px-3 text-sm">
            Áp dụng
          </button>
        </form>
      )}
    </div>
  );
}
