import { useEffect, useRef, useState } from 'react';

interface Props {
  src: string;
  fileName: string;
  index: number;
  caption: string;
}

function CuteCamera() {
  return (
    <svg viewBox="0 0 64 52" className="h-14 w-14 drop-shadow" aria-hidden>
      <rect x="4" y="12" width="56" height="36" rx="10" fill="#fff" stroke="#ec4899" strokeWidth="3" />
      <rect x="20" y="5" width="20" height="10" rx="4" fill="#ff9ec4" stroke="#ec4899" strokeWidth="3" />
      <circle cx="32" cy="30" r="11" fill="#ffd6e7" stroke="#ec4899" strokeWidth="3" />
      <path d="M32 35.5c-4-2.6-6-4.6-5-7 .8-1.8 3.3-2 5 0 1.7-2 4.2-1.8 5 0 1 2.4-1 4.4-5 7z" fill="#ec4899" />
      <circle cx="50" cy="20" r="2.5" fill="#ffd79a" />
      <circle cx="14" cy="34" r="2.2" fill="#ff9ec4" opacity=".7" />
    </svg>
  );
}

/** Khung Polaroid dán washi tape; ảnh lỗi/chưa có → khung chờ hồng pastel (không bao giờ hiện icon ảnh vỡ) */
export function Polaroid({ src, fileName, index, caption }: Props) {
  const [status, setStatus] = useState<'loading' | 'ok' | 'missing'>('loading');
  const imgRef = useRef<HTMLImageElement>(null);
  const no = String(index).padStart(2, '0');

  useEffect(() => {
    setStatus('loading');
    const img = imgRef.current;
    if (img?.complete) setStatus(img.naturalWidth > 0 ? 'ok' : 'missing');
  }, [src]);

  return (
    <figure className="polaroid mx-auto w-full max-w-[260px] md:max-w-[300px]" style={{ rotate: index % 2 ? '-3deg' : '2.5deg' }}>
      <span className="washi washi-left" aria-hidden />
      <span className="washi washi-right" aria-hidden />
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[3px] bg-[#ffe4ef]">
        {status !== 'ok' && (
          <div className={`photo-placeholder absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center ${status === 'loading' ? 'is-loading' : ''}`}>
            <CuteCamera />
            <p className="font-round text-sm font-bold text-[#be185d]">Khung ảnh {no}</p>
            <p className="font-round text-[11px] leading-snug text-[#9d4b73]">(chờ thêm ảnh {fileName})</p>
          </div>
        )}
        {status !== 'missing' && (
          <img
            ref={imgRef}
            src={src}
            alt={caption}
            loading="lazy"
            decoding="async"
            onLoad={() => setStatus('ok')}
            onError={() => setStatus('missing')}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${status === 'ok' ? 'opacity-100' : 'opacity-0'}`}
          />
        )}
      </div>
      <figcaption className="pt-3 text-center font-script text-xl text-[#9d174d]">{caption}</figcaption>
    </figure>
  );
}
