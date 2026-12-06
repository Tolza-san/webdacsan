import { deflateSync } from "node:zlib";

function crc32(buf: Buffer): number {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}

function khoi(loai: string, du: Buffer): Buffer {
  const dai = Buffer.alloc(4);
  dai.writeUInt32BE(du.length);
  const phanCrc = Buffer.concat([Buffer.from(loai, "ascii"), du]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(phanCrc));
  return Buffer.concat([dai, phanCrc, crc]);
}

/** PNG màu đặc `rong × cao` (RGB) tạo trong bộ nhớ, không ghi file: dùng làm ảnh thử tải lên. */
export function taoPng(rong = 160, cao = 200, mau: [number, number, number] = [180, 90, 40]): Buffer {
  const dong = Buffer.alloc(1 + rong * 3);
  for (let x = 0; x < rong; x++) dong.set(mau, 1 + x * 3);
  const tho = Buffer.concat(Array.from({ length: cao }, () => dong));
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(rong, 0);
  ihdr.writeUInt32BE(cao, 4);
  ihdr[8] = 8; // 8 bit
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    khoi("IHDR", ihdr),
    khoi("IDAT", deflateSync(tho)),
    khoi("IEND", Buffer.alloc(0)),
  ]);
}

export const TEP_ANH = (ten = "anh-thu.png") => ({ name: ten, mimeType: "image/png", buffer: taoPng() });

import fs from "node:fs";
import path from "node:path";

const THU_MUC_UPLOADS = path.join(process.cwd(), "public", "uploads");

/**
 * Ghi nhớ các file đang có trong public/uploads; hàm trả về xoá những file mới sinh sau đó
 * (và cả thư mục nếu trước đó chưa có). Gọi trong afterAll để test không để rác ở local.
 */
export function ghiNhoUploads(): () => void {
  const coThuMuc = fs.existsSync(THU_MUC_UPLOADS);
  const truoc = new Set(coThuMuc ? fs.readdirSync(THU_MUC_UPLOADS) : []);
  return () => {
    if (!fs.existsSync(THU_MUC_UPLOADS)) return;
    for (const f of fs.readdirSync(THU_MUC_UPLOADS)) if (!truoc.has(f)) fs.rmSync(path.join(THU_MUC_UPLOADS, f), { force: true });
    if (!coThuMuc && fs.readdirSync(THU_MUC_UPLOADS).length === 0) fs.rmdirSync(THU_MUC_UPLOADS);
  };
}

export const coFileUpload = (url: string) => fs.existsSync(path.join(process.cwd(), "public", url));
