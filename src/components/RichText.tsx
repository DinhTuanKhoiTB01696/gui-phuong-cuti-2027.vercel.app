import { Fragment, type ReactNode } from 'react';

interface RichTextProps {
  text: string;
  /** Khi true, vệt bút nhớ hồng phấn quét mượt từ trái sang phải */
  lit?: boolean;
  /** Độ trễ cơ sở để nhiều câu tô nổi lần lượt nối tiếp nhau */
  baseDelay?: number;
}

/** Chuyển `**câu đắt giá**` → bút nhớ hồng quét mượt, `*nghiêng*` → in nghiêng */
export function RichText({ text, lit = true, baseDelay = 0.25 }: RichTextProps) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
  let hlCount = 0;

  return (
    <>
      {parts.map((p, i): ReactNode => {
        if (p.startsWith('**') && p.endsWith('**')) {
          const delay = baseDelay + hlCount++ * 0.22;
          return (
            <mark
              key={i}
              className={`hl-sweep ${lit ? 'is-lit' : ''}`}
              style={{ transitionDelay: lit ? `${delay}s` : '0s' }}
            >
              {p.slice(2, -2)}
            </mark>
          );
        }
        if (p.startsWith('*') && p.endsWith('*') && p.length > 2) {
          return (
            <em key={i} className="font-medium text-[#9d174d]">
              {p.slice(1, -1)}
            </em>
          );
        }
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}
