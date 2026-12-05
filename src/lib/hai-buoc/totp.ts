import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * TOTP (RFC 6238, HMAC-SHA1, 6 số, bước 30 giây): chuẩn mà Google Authenticator, Microsoft
 * Authenticator, 1Password… đều dùng. Viết tay vì chỉ cần vài chục dòng; kiểm bằng vector của RFC.
 */

const BUOC_GIAY = 30;
const SO_CHU_SO = 6;
const BANG_BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Ma(buf: Uint8Array): string {
  let bit = 0;
  let giaTri = 0;
  let ra = "";
  for (const b of buf) {
    giaTri = (giaTri << 8) | b;
    bit += 8;
    while (bit >= 5) {
      ra += BANG_BASE32[(giaTri >>> (bit - 5)) & 31];
      bit -= 5;
    }
  }
  if (bit > 0) ra += BANG_BASE32[(giaTri << (5 - bit)) & 31];
  return ra;
}

export function base32Giai(s: string): Buffer {
  const sach = s.toUpperCase().replace(/[\s=]/g, "");
  let bit = 0;
  let giaTri = 0;
  const ra: number[] = [];
  for (const c of sach) {
    const i = BANG_BASE32.indexOf(c);
    if (i < 0) throw new Error("Khoá base32 không hợp lệ");
    giaTri = (giaTri << 5) | i;
    bit += 5;
    if (bit >= 8) {
      ra.push((giaTri >>> (bit - 8)) & 255);
      bit -= 8;
    }
  }
  return Buffer.from(ra);
}

/** Khoá mới: 20 byte ngẫu nhiên (160 bit, đúng khuyến nghị cho SHA1), dạng base32. */
export function taoKhoaTotp(): string {
  return base32Ma(randomBytes(20));
}

/** Số bước 30 giây tính từ epoch. */
export const buocTai = (thoiDiem: Date) => Math.floor(thoiDiem.getTime() / 1000 / BUOC_GIAY);

/** Mã TOTP của một bước (HOTP, RFC 4226). */
export function maTaiBuoc(khoa: Buffer, buoc: number, soChuSo = SO_CHU_SO): string {
  const dem = Buffer.alloc(8);
  dem.writeBigUInt64BE(BigInt(buoc));
  const h = createHmac("sha1", khoa).update(dem).digest();
  const lech = h[h.length - 1] & 0xf;
  const so = ((h[lech] & 0x7f) << 24) | (h[lech + 1] << 16) | (h[lech + 2] << 8) | h[lech + 3];
  return String(so % 10 ** soChuSo).padStart(soChuSo, "0");
}

/**
 * Kiểm mã, cho lệch ±1 bước (đồng hồ điện thoại sai vài giây). Trả bước khớp (để chặn dùng lại
 * cùng một mã), hoặc null. `sauBuoc`: chỉ nhận bước lớn hơn bước đã dùng lần trước.
 */
export function kiemTraTotp(khoaBase32: string, ma: string, bayGio: Date, sauBuoc = -1): number | null {
  if (!/^\d{6}$/.test(ma)) return null;
  const khoa = base32Giai(khoaBase32);
  const hienTai = buocTai(bayGio);
  for (const buoc of [hienTai - 1, hienTai, hienTai + 1]) {
    if (buoc <= sauBuoc) continue;
    if (timingSafeEqual(Buffer.from(maTaiBuoc(khoa, buoc)), Buffer.from(ma))) return buoc;
  }
  return null;
}

/** URI cho app xác thực (mã QR): otpauth://totp/<nhà phát hành>:<email>?secret=…&issuer=… */
export function uriOtpauth(khoaBase32: string, email: string, nhaPhatHanh: string): string {
  const nhan = encodeURIComponent(`${nhaPhatHanh}:${email}`);
  const q = new URLSearchParams({ secret: khoaBase32, issuer: nhaPhatHanh, algorithm: "SHA1", digits: "6", period: "30" });
  return `otpauth://totp/${nhan}?${q}`;
}
