import ReactMarkdown from "react-markdown";

/** Markdown cơ bản (giới thiệu Địa danh, trang chính sách). Không cho HTML thô. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="space-y-4 leading-relaxed text-stone-700 [&_a]:underline [&_h2]:mt-8 [&_h2]:font-heading [&_h2]:text-2xl [&_h2]:text-navy [&_h3]:mt-6 [&_h3]:font-semibold [&_h3]:text-navy [&_li]:ml-5 [&_ol]:list-decimal [&_table]:w-full [&_td]:border-b [&_td]:py-1 [&_th]:border-b [&_th]:py-1 [&_th]:text-left [&_ul]:list-disc">
      <ReactMarkdown>{children}</ReactMarkdown>
    </div>
  );
}
