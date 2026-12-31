import { Fragment, type ReactNode } from 'react';

/** Chuyển `**câu đắt giá**` → tô bút nhớ hồng, `*nghiêng*` → in nghiêng */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i): ReactNode => {
        if (p.startsWith('**') && p.endsWith('**')) return <mark key={i} className="hl">{p.slice(2, -2)}</mark>;
        if (p.startsWith('*') && p.endsWith('*') && p.length > 2) return <em key={i} className="text-[#9d174d]">{p.slice(1, -1)}</em>;
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}
