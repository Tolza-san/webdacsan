"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { layXa } from "@/app/(cua-hang)/hanh-dong";
import { datDiaChiMacDinh, luuDiaChiSo, xoaDiaChiSo } from "@/app/(cua-hang)/tai-khoan/hanh-dong";
import type { Tinh } from "@/lib/dia-gioi";

export type DiaChiHien = {
  id: number;
  nguoiNhan: string;
  sdt: string;
  tinhMa: string;
  tinhTen: string;
  xaMa: string;
  xaTen: string;
  diaChiChiTiet: string;
  macDinh: boolean;
};

/** Danh sách Sổ địa chỉ (mặc định đứng đầu) + form thêm/sửa. Server action gọi refresh() nên danh sách tự cập nhật. */
export function SoDiaChi({ ds, danhSachTinh }: { ds: DiaChiHien[]; danhSachTinh: Tinh[] }) {
  // null: không mở form; "moi": thêm; số: sửa địa chỉ đó.
  const [dangSua, setDangSua] = useState<null | "moi" | number>(null);
  const nutThem = useRef<HTMLButtonElement>(null);
  const dcSua = typeof dangSua === "number" ? ds.find((d) => d.id === dangSua) : undefined;

  const dong = () => {
    setDangSua(null);
    requestAnimationFrame(() => nutThem.current?.focus());
  };

  return (
    <div className="mt-6 space-y-6">
      {ds.length === 0 && dangSua === null && <p className="border border-stone-200 bg-cream-deep p-6">Bạn chưa lưu địa chỉ nào.</p>}
      {ds.length > 0 && (
        <ul className="space-y-3">
          {ds.map((d) =>
            dangSua === d.id ? (
              <li key={d.id}>
                <FormDiaChi danhSachTinh={danhSachTinh} dc={dcSua} onXong={dong} />
              </li>
            ) : (
              <li key={d.id}>
                <TheDiaChi dc={d} onSua={() => setDangSua(d.id)} />
              </li>
            ),
          )}
        </ul>
      )}
      {dangSua === "moi" ? (
        <FormDiaChi danhSachTinh={danhSachTinh} laDauTien={ds.length === 0} onXong={dong} />
      ) : (
        ds.length < 20 && (
          <button ref={nutThem} type="button" onClick={() => setDangSua("moi")} className="border border-son-mai px-6 py-2.5">
            Thêm địa chỉ
          </button>
        )
      )}
    </div>
  );
}

function TheDiaChi({ dc, onSua }: { dc: DiaChiHien; onSua: () => void }) {
  const [hoiXoa, setHoiXoa] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [dang, batDau] = useTransition();
  const idHoi = useId();
  const chay = (f: () => Promise<{ ok: true } | { ok: false; loi: string }>) =>
    batDau(async () => {
      setLoi(null);
      const kq = await f();
      if (!kq.ok) setLoi(kq.loi);
    });

  return (
    <article aria-label={`Địa chỉ của ${dc.nguoiNhan}`} className="border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-medium">{dc.nguoiNhan}</p>
        <p className="text-sm text-stone-600">{dc.sdt}</p>
        {dc.macDinh && <span className="bg-son-mai px-2 py-0.5 text-xs uppercase tracking-wider text-gold">Mặc định</span>}
      </div>
      <p className="mt-1 text-sm">
        {dc.diaChiChiTiet}, {dc.xaTen}, {dc.tinhTen}
      </p>
      {hoiXoa ? (
        <div role="alertdialog" aria-labelledby={idHoi} className="mt-3 border border-red-200 bg-red-50 p-3">
          <p id={idHoi} className="text-sm">
            Xoá địa chỉ này khỏi sổ?
          </p>
          <div className="mt-2 flex gap-3 text-sm">
            <button type="button" disabled={dang} onClick={() => chay(() => xoaDiaChiSo(dc.id))} className="bg-red-800 px-4 py-1.5 text-white disabled:opacity-60">
              {dang ? "Đang xoá…" : "Xoá"}
            </button>
            <button type="button" onClick={() => setHoiXoa(false)} className="px-4 py-1.5 underline">
              Không xoá
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          <button type="button" onClick={onSua} className="underline">
            Sửa
          </button>
          {!dc.macDinh && (
            <button type="button" disabled={dang} onClick={() => chay(() => datDiaChiMacDinh(dc.id))} className="underline disabled:opacity-60">
              Đặt làm mặc định
            </button>
          )}
          <button type="button" onClick={() => setHoiXoa(true)} className="text-red-800 underline">
            Xoá
          </button>
        </div>
      )}
      {loi && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {loi}
        </p>
      )}
    </article>
  );
}

function FormDiaChi({ danhSachTinh, dc, laDauTien, onXong }: { danhSachTinh: Tinh[]; dc?: DiaChiHien; laDauTien?: boolean; onXong: () => void }) {
  const [gt, setGt] = useState({
    nguoiNhan: dc?.nguoiNhan ?? "",
    sdt: dc?.sdt ?? "",
    tinhMa: dc?.tinhMa ?? "",
    xaMa: dc?.xaMa ?? "",
    diaChiChiTiet: dc?.diaChiChiTiet ?? "",
    macDinh: dc?.macDinh ?? false,
  });
  const [loi, setLoi] = useState<string | null>(null);
  const [dang, batDau] = useTransition();
  const id = useId();
  const oDau = useRef<HTMLInputElement>(null);
  const moTaLoi = loi ? `${id}-loi` : undefined;

  useEffect(() => {
    oDau.current?.focus();
  }, []);

  function gui(e: React.FormEvent) {
    e.preventDefault();
    if (!gt.xaMa) {
      setLoi("Vui lòng chọn Phường/Xã trong danh sách gợi ý.");
      return;
    }
    batDau(async () => {
      setLoi(null);
      const kq = await luuDiaChiSo(gt, dc?.id);
      if (kq.ok) onXong();
      else setLoi(kq.loi);
    });
  }

  const nhan = (k: string, chu: string) => (
    <label htmlFor={`${id}-${k}`} className="mb-1 block text-sm">
      {chu}
    </label>
  );

  return (
    <form onSubmit={gui} aria-labelledby={`${id}-tieu-de`} className="space-y-4 border border-stone-300 bg-white p-4">
      <h2 id={`${id}-tieu-de`} className="font-heading text-xl">
        {dc ? "Sửa địa chỉ" : "Thêm địa chỉ"}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          {nhan("ten", "Người nhận")}
          <input ref={oDau} id={`${id}-ten`} required autoComplete="name" value={gt.nguoiNhan} onChange={(e) => setGt({ ...gt, nguoiNhan: e.target.value })} aria-describedby={moTaLoi} className="o-nhap" />
        </div>
        <div>
          {nhan("sdt", "Số điện thoại")}
          <input id={`${id}-sdt`} required type="tel" inputMode="tel" autoComplete="tel" value={gt.sdt} onChange={(e) => setGt({ ...gt, sdt: e.target.value })} aria-describedby={moTaLoi} className="o-nhap" />
        </div>
      </div>
      <div>
        {nhan("tinh", "Tỉnh/Thành")}
        <select id={`${id}-tinh`} required value={gt.tinhMa} onChange={(e) => setGt({ ...gt, tinhMa: e.target.value, xaMa: "" })} aria-describedby={moTaLoi} className="o-nhap">
          <option value="">Chọn Tỉnh/Thành</option>
          {danhSachTinh.map((t) => (
            <option key={t.ma} value={t.ma}>
              {t.ten}
            </option>
          ))}
        </select>
      </div>
      <OXa
        key={gt.tinhMa}
        tinhMa={gt.tinhMa}
        tenBanDau={dc && gt.tinhMa === dc.tinhMa && gt.xaMa === dc.xaMa ? dc.xaTen : ""}
        xaMa={gt.xaMa}
        moTaLoi={moTaLoi}
        onChon={(xaMa) => setGt((g) => ({ ...g, xaMa }))}
      />
      <div>
        {nhan("chi-tiet", "Số nhà, tên đường")}
        <input id={`${id}-chi-tiet`} required autoComplete="street-address" value={gt.diaChiChiTiet} onChange={(e) => setGt({ ...gt, diaChiChiTiet: e.target.value })} aria-describedby={moTaLoi} className="o-nhap" />
      </div>
      {laDauTien ? (
        <p className="text-sm text-stone-600">Địa chỉ đầu tiên sẽ là địa chỉ mặc định.</p>
      ) : (
        !dc?.macDinh && (
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={gt.macDinh} onChange={(e) => setGt({ ...gt, macDinh: e.target.checked })} className="size-4" />
            Đặt làm mặc định
          </label>
        )
      )}
      {loi && (
        <p id={moTaLoi} role="alert" className="text-sm text-red-700">
          {loi}
        </p>
      )}
      <div className="flex gap-3">
        <button type="submit" disabled={dang} className="bg-son-mai px-6 py-2.5 text-[#f1e3c6] disabled:bg-stone-300 disabled:text-stone-800">
          {dang ? "Đang lưu…" : "Lưu địa chỉ"}
        </button>
        <button type="button" onClick={onXong} className="px-4 py-2.5 underline">
          Huỷ
        </button>
      </div>
    </form>
  );
}

/** Phường/Xã: chỉ mở sau khi chọn tỉnh; tìm bằng datalist gốc (giống trang thanh toán). */
function OXa({ tinhMa, tenBanDau, xaMa, moTaLoi, onChon }: { tinhMa: string; tenBanDau: string; xaMa: string; moTaLoi?: string; onChon: (ma: string) => void }) {
  const [ds, setDs] = useState<{ ma: string; ten: string }[]>([]);
  const [chu, setChu] = useState(tenBanDau);
  const id = useId();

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
    <div>
      <label htmlFor={id} className="mb-1 block text-sm">
        Phường/Xã
      </label>
      <input
        id={id}
        list={`${id}-ds`}
        disabled={!tinhMa}
        required
        placeholder={tinhMa ? "Gõ để tìm Phường/Xã" : "Chọn Tỉnh/Thành trước"}
        value={chu}
        onChange={(e) => {
          setChu(e.target.value);
          onChon(ds.find((x) => x.ten === e.target.value)?.ma ?? "");
        }}
        aria-describedby={moTaLoi}
        className="o-nhap disabled:bg-stone-100"
        autoComplete="off"
      />
      <datalist id={`${id}-ds`}>
        {ds.map((x) => (
          <option key={x.ma} value={x.ten} />
        ))}
      </datalist>
      {chu && !xaMa && <p className="mt-1 text-xs text-stone-600">Chọn một Phường/Xã trong danh sách gợi ý.</p>}
    </div>
  );
}
