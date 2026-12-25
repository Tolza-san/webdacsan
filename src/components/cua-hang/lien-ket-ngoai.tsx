import { cn } from "@/lib/utils";
import { MoTheMoi } from "./mo-the-moi";

/**
 * Nút liên hệ Cửa hàng qua Zalo và Facebook: đường link thường mở thẻ mới, không nhúng plugin.
 * Logo lấy từ Simple Icons (CC0); một màu `currentColor`, phần chữ/ký hiệu là lỗ khoét nên hợp mọi nền.
 */

// Chữ "Zalo" thu nhỏ 80% và khoét trong ô vuông bo góc (mô phỏng biểu tượng ứng dụng).
const PATH_ZALO =
  "M6 0h12a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V6a6 6 0 0 1 6-6Z M 12.392 10.618 v -0.36 h 1.077 v 5.057 h -0.616 a 0.461 0.461 0 0 1 -0.461 -0.458 l 0 0 a 2.618 2.618 0 0 1 -1.55 0.506 c -1.451 0 -2.628 -1.176 -2.628 -2.626 0 -1.45 1.176 -2.626 2.628 -2.626 a 2.618 2.618 0 0 1 1.55 0.506 l 0 0 zM 7.935 8.632 v 0.164 c 0 0.306 -0.041 0.556 -0.24 0.848 l -0.024 0.027 c -0.043 0.049 -0.145 0.165 -0.194 0.227 L 4.019 14.24 h 3.916 v 0.615 a 0.461 0.461 0 0 1 -0.461 0.461 H 2.4 v -0.29 c 0 -0.355 0.088 -0.513 0.2 -0.678 L 6.287 9.784 H 2.554 V 8.632 h 5.381 zm 6.841 6.684 a 0.384 0.384 0 0 1 -0.384 -0.384 v -6.3 h 1.153 v 6.684 H 14.776 zM 18.955 10.08 C 20.416 10.08 21.6 11.265 21.6 12.724 c 0 1.46 -1.184 2.645 -2.645 2.645 -1.461 0 -2.645 -1.185 -2.645 -2.645 0 -1.459 1.184 -2.644 2.645 -2.644 zm -8.113 4.202 c 0.854 0 1.546 -0.692 1.546 -1.545 0 -0.852 -0.692 -1.544 -1.546 -1.544 s -1.546 0.692 -1.546 1.544 c 0 0.853 0.692 1.545 1.546 1.545 zm 8.113 -0.003 c 0.859 0 1.556 -0.697 1.556 -1.556 0 -0.858 -0.697 -1.555 -1.556 -1.555 -0.86 0 -1.556 0.696 -1.556 1.555 0 0.86 0.696 1.556 1.556 1.556 z";

const PATH_FACEBOOK =
  "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z";

function Logo({ d, className }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-5 shrink-0", className)}>
      <path fill="currentColor" fillRule="evenodd" d={d} />
    </svg>
  );
}

export type LienKetNgoai = { zalo: string; facebook: string };

/** `mauHang`: logo theo màu của Zalo/Facebook (nền sáng); không thì một màu theo chữ (nền tối). */
export function NutLienKetNgoai({ lienKet, mauHang = false, className }: { lienKet: LienKetNgoai; mauHang?: boolean; className?: string }) {
  const nut = [
    lienKet.zalo && { ten: "Zalo", href: lienKet.zalo, d: PATH_ZALO, mau: "text-[#0068ff]" },
    lienKet.facebook && { ten: "Facebook", href: lienKet.facebook, d: PATH_FACEBOOK, mau: "text-[#0866ff]" },
  ].filter((n) => !!n);
  if (nut.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap gap-x-4", className)}>
      {nut.map((n) => (
        <li key={n.ten}>
          {/* Cao 44px để chạm dễ trên điện thoại. */}
          <a href={n.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 hover:underline">
            <Logo d={n.d} className={mauHang ? n.mau : undefined} />
            {n.ten}
            <MoTheMoi />
          </a>
        </li>
      ))}
    </ul>
  );
}
