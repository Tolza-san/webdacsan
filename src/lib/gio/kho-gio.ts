"use client";

import { useSyncExternalStore } from "react";
import { docGio, khoaDong, type DongGio } from "@/lib/dat-don/dong-gio";
import { SO_LUONG_TOI_DA } from "@/lib/tien/tinh-tien-don";

/**
 * Giỏ hàng ở trình duyệt (localStorage), đồng bộ giữa các tab qua sự kiện `storage`.
 * Chỉ lưu slug + số lượng; giá luôn do server tính lại.
 */

const KHOA = "gio-hang:v1";
const RONG: DongGio[] = [];
const nguoiNghe = new Set<() => void>();
let banChup: DongGio[] = RONG;
let daDoc = false;

function doc(): DongGio[] {
  try {
    return docGio(JSON.parse(localStorage.getItem(KHOA) ?? "[]")) ?? RONG;
  } catch {
    return RONG;
  }
}

function ghi(gio: DongGio[]) {
  banChup = gio;
  localStorage.setItem(KHOA, JSON.stringify(gio));
  for (const f of nguoiNghe) f();
}

function layBanChup() {
  if (!daDoc) {
    banChup = doc();
    daDoc = true;
  }
  return banChup;
}

function dangKy(f: () => void) {
  nguoiNghe.add(f);
  const khiDoiTabKhac = (e: StorageEvent) => {
    if (e.key === KHOA) {
      banChup = doc();
      f();
    }
  };
  window.addEventListener("storage", khiDoiTabKhac);
  return () => {
    nguoiNghe.delete(f);
    window.removeEventListener("storage", khiDoiTabKhac);
  };
}

/** Giỏ hiện tại. Lúc render ở server (và lần hydrate đầu) là giỏ rỗng. */
export function useGio(): DongGio[] {
  return useSyncExternalStore(dangKy, layBanChup, () => RONG);
}

export const tongSoLuong = (gio: DongGio[]) => gio.reduce((t, d) => t + d.soLuong, 0);

// --- Số lần khách bấm thêm vào giỏ trong tab này: để số đếm trên nút giỏ "nảy" đúng lúc thêm,
// không nảy khi giỏ được đọc lại lúc tải trang hay đổi ở tab khác.
const ngheThem = new Set<() => void>();
let lanThem = 0;
export function useLanThem(): number {
  return useSyncExternalStore(
    (f) => {
      ngheThem.add(f);
      return () => ngheThem.delete(f);
    },
    () => lanThem,
    () => 0,
  );
}

export function themVaoGio(dong: DongGio) {
  lanThem++;
  for (const f of ngheThem) f();
  const gio = layBanChup();
  const khoa = khoaDong(dong);
  const cu = gio.find((d) => khoaDong(d) === khoa);
  ghi(
    cu
      ? gio.map((d) => (d === cu ? { ...d, soLuong: Math.min(SO_LUONG_TOI_DA, d.soLuong + dong.soLuong) } : d))
      : [...gio, dong],
  );
}

export function datSoLuong(khoa: string, soLuong: number) {
  ghi(
    layBanChup().map((d) =>
      khoaDong(d) === khoa ? { ...d, soLuong: Math.max(1, Math.min(SO_LUONG_TOI_DA, soLuong)) } : d,
    ),
  );
}

export function xoaDong(khoa: string) {
  ghi(layBanChup().filter((d) => khoaDong(d) !== khoa));
}

export function xoaGio() {
  ghi(RONG);
}

// --- Ngăn kéo giỏ (máy tính) ---
const ngheNganKeo = new Set<() => void>();
let nganKeoMo = false;
export function moNganKeo(mo: boolean) {
  nganKeoMo = mo;
  for (const f of ngheNganKeo) f();
}
export function useNganKeo(): boolean {
  return useSyncExternalStore(
    (f) => {
      ngheNganKeo.add(f);
      return () => ngheNganKeo.delete(f);
    },
    () => nganKeoMo,
    () => false,
  );
}
