/** Mô tả cho thẻ meta: bỏ Markdown đơn giản, gộp khoảng trắng, cắt khoảng 160 ký tự ở ranh giới từ (mục 13). */
export function catMoTa(van: string, toiDa = 160): string {
  const tron = van.replace(/[#*_>`[\]()]/g, "").replace(/\s+/g, " ").trim();
  if (tron.length <= toiDa) return tron;
  const cat = tron.slice(0, toiDa - 1);
  return `${cat.slice(0, Math.max(cat.lastIndexOf(" "), toiDa / 2))}…`;
}
