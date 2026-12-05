"use client";

export function NutIn() {
  return (
    <button type="button" onClick={() => window.print()} className="bg-son-mai px-6 py-2 text-[#f1e3c6] print:hidden">
      In / Lưu PDF
    </button>
  );
}
