/**
 * Chuẩn hoá SĐT về `0xxxxxxxxx` (mục 2). Nhận khoảng trắng, dấu chấm, gạch, tiền tố +84/84.
 * Chỉ nhận số di động (đầu 03, 05, 07, 08, 09); trả null nếu không hợp lệ.
 */
export function chuanHoaSdt(nhap: string): string | null {
  let so = nhap.replace(/[\s.\-()]/g, "");
  if (so.startsWith("+84")) so = `0${so.slice(3)}`;
  else if (so.startsWith("84") && so.length === 11) so = `0${so.slice(2)}`;
  return /^0[35789]\d{8}$/.test(so) ? so : null;
}
