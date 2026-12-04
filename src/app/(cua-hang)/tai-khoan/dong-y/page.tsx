import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { NhanNho } from "@/components/cua-hang/nhan-nho";
import { FormDongY } from "@/components/cua-hang/tai-khoan/form-dong-y";
import { getDb } from "@/db";
import { yeuCauKhach } from "@/lib/quyen";
import { duongQuayLaiAnToan } from "@/lib/tai-khoan/duong-dan";
import { daDongY } from "@/lib/tai-khoan/tai-khoan";

export const metadata: Metadata = { title: "Điều khoản sử dụng tài khoản" };

/** Lần đăng nhập đầu: ghi Bản ghi đồng ý (mục 8, 10.2). */
export default function TrangDongY({ searchParams }: PageProps<"/tai-khoan/dong-y">) {
  return (
    <div className="mx-auto max-w-xl px-4 py-12 md:py-20">
      <NhanNho>Tài khoản</NhanNho>
      <h1 className="mt-2 font-heading text-3xl md:text-4xl">Chào mừng bạn</h1>
      <p className="mt-2 text-sm text-stone-600">
        Trước khi dùng tài khoản, vui lòng xem và đồng ý với điều khoản của chúng tôi.
      </p>
      <Suspense fallback={<div className="mt-8 h-48" />}>
        <NoiDung searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NoiDung({ searchParams }: Pick<PageProps<"/tai-khoan/dong-y">, "searchParams">) {
  const tiep = duongQuayLaiAnToan((await searchParams).tiep);
  const nd = await yeuCauKhach(`/tai-khoan/dong-y?tiep=${encodeURIComponent(tiep)}`);
  if (await daDongY(getDb(), nd.id)) redirect(tiep);
  return (
    <>
      <p className="mt-6 text-sm">
        Bạn đang đăng nhập bằng <strong>{nd.email}</strong>.
      </p>
      <FormDongY tiep={tiep} />
    </>
  );
}
