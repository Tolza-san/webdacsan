/**
 * Chuỗi VietQR theo chuẩn EMVCo QR của NAPAS (mục 6.1): QR động có số tiền và nội dung,
 * chuyển tới số tài khoản. Không dùng thư viện ngoài để kiểm soát và test được từng trường.
 * [P2] Thử quét bằng nhiều app ngân hàng thật trước khi vận hành (mục 19).
 */

const tlv = (id: string, giaTri: string) => `${id}${String(giaTri.length).padStart(2, "0")}${giaTri}`;

/** CRC-16/CCITT-FALSE (đa thức 0x1021, giá trị đầu 0xFFFF), 4 ký tự hex in hoa. */
export function crc16Ccitt(chuoi: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(chuoi)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function taoChuoiVietQr(d: { bin: string; soTaiKhoan: string; soTien: number; noiDung: string }): string {
  if (!/^\d{6}$/.test(d.bin)) throw new RangeError("BIN ngân hàng phải gồm 6 chữ số");
  if (!/^[0-9A-Za-z]{1,19}$/.test(d.soTaiKhoan)) throw new RangeError("Số tài khoản không hợp lệ");
  if (!Number.isSafeInteger(d.soTien) || d.soTien <= 0) throw new RangeError("Số tiền phải là số nguyên dương");
  if (!/^[0-9A-Za-z ]{1,25}$/.test(d.noiDung)) throw new RangeError("Nội dung chỉ gồm chữ không dấu, số, khoảng trắng");

  const taiKhoan = tlv("00", "A000000727") + tlv("01", tlv("00", d.bin) + tlv("01", d.soTaiKhoan)) + tlv("02", "QRIBFTTA");
  const than =
    tlv("00", "01") +
    tlv("01", "12") +
    tlv("38", taiKhoan) +
    tlv("53", "704") +
    tlv("54", String(d.soTien)) +
    tlv("58", "VN") +
    tlv("62", tlv("08", d.noiDung)) +
    "6304";
  return than + crc16Ccitt(than);
}

/** Đọc một tầng TLV (dùng cho test và gỡ lỗi). */
export function docTlv(chuoi: string): Record<string, string> {
  const kq: Record<string, string> = {};
  for (let i = 0; i < chuoi.length; ) {
    const id = chuoi.slice(i, i + 2);
    const dai = Number(chuoi.slice(i + 2, i + 4));
    kq[id] = chuoi.slice(i + 4, i + 4 + dai);
    i += 4 + dai;
  }
  return kq;
}
