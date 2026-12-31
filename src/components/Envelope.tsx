import { useState } from 'react';

export function Envelope({ onOpened }: { onOpened: () => void }) {
  const [open, setOpen] = useState(false);

  const handleOpen = () => {
    if (open) return;
    setOpen(true);
    window.setTimeout(onOpened, 1700);
  };

  return (
    <section className="flex min-h-[100dvh] flex-col items-center justify-center px-5 py-20 text-center">
      <p className="fade-up font-display text-2xl font-semibold italic text-paper sm:text-4xl">
        Mở phong bì đầu năm gửi Nguyễn Mỹ Phương 💌
      </p>
      <p className="fade-up mt-2 font-round text-sm text-blush/80" style={{ animationDelay: '.15s' }}>
        Bên trong có 5 tấm bưu thiếp 2 mặt nè
      </p>

      <button
        type="button"
        data-no-sky
        onClick={handleOpen}
        aria-label="Mở phong bì"
        className={`envelope fade-up mt-12 ${open ? 'is-open' : ''}`}
        style={{ animationDelay: '.3s' }}
      >
        <span className="env-back" />
        <span className="env-letter">
          <span className="font-display text-sm italic text-magenta">Happy New Year</span>
          <span className="font-display text-3xl font-extrabold text-[#9d174d]">2027</span>
          <span className="font-script text-lg text-magenta">gửi Mỹ Phương</span>
        </span>
        <span className="env-front" />
        <span className="env-flap" />
        <span className="wax-seal">
          <span>❤</span>
        </span>
        <span className="env-stamp">To: Nguyễn Mỹ Phương 🩷</span>
      </button>

      <button
        type="button"
        data-no-sky
        onClick={handleOpen}
        disabled={open}
        className="fade-up glow-button mt-12 rounded-full px-7 py-3 font-round text-base font-bold text-white disabled:opacity-60"
        style={{ animationDelay: '.45s' }}
      >
        {open ? 'Đang mở nè... ✨' : 'Mở phong bì ✉️'}
      </button>
    </section>
  );
}
