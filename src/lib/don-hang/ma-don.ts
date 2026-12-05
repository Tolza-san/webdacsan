/** Mã đơn và token (mục 5.1). */

export const BANG_KY_TU_MA_DON = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 ký tự, đã bỏ 0/O, 1/I

const ngauNhien = (n: number) => crypto.getRandomValues(new Uint8Array(n));

/** `DS` + 6 ký tự ngẫu nhiên. 32 = 2⁵ nên lấy 5 bit thấp của mỗi byte, không lệch phân phối. */
export function taoMaDon(nguon: (n: number) => Uint8Array = ngauNhien): string {
  const bytes = nguon(6);
  let ma = "DS";
  for (const b of bytes) ma += BANG_KY_TU_MA_DON[b & 31];
  return ma;
}

/** Token bí mật cho link trang đơn: 32 byte ngẫu nhiên, base64url (43 ký tự). */
export function taoToken(): string {
  return Buffer.from(ngauNhien(32)).toString("base64url");
}
