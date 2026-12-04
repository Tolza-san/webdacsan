import { NextResponse } from "next/server";

/**
 * Lớp chặn thứ nhất cho công cụ dev: ở production `/dev/*` trả 404 (mục 15.1).
 * Mỗi route dev còn tự kiểm tra lần nữa (src/app/dev/layout.tsx).
 */
export function proxy() {
  if (process.env.APP_ENV === "production") {
    return new NextResponse("Not Found", { status: 404 });
  }
  return NextResponse.next();
}

export const config = { matcher: "/dev/:path*" };
