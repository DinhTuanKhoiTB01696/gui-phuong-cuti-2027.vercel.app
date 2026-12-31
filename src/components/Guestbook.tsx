import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Camera, Copy, Pin } from 'lucide-react';
import { burstNoteConfetti } from '../fx/confetti';
import { emojiRain } from '../fx/emojiRain';
import { fireworks } from '../fx/fireworks';
import { copyText, formatDateVi } from '../utils/clipboard';
import { downloadBlob, renderNotePng } from '../utils/noteImage';
import { loadLocalNotes, saveLocalNotes, syncNoteToRemote, type GuestNote } from '../utils/notesSync';
import { BlurFade } from './ui/BlurFade';
import { PaperGrain } from './ui/PaperGrain';
import { ShimmerButton } from './ui/ShimmerButton';

const MOODS = ['Cười xỉu vì thiệp sến 😂', 'Cảm động nhẹ 🥹', 'Chốt kèo đi chơi xa ✈️', 'Chúc năm mới Khôi 🫶'];
const KHOI_NOTE =
  'Đọc xong mấy tấm thiệp hơi sến này rồi, bà có cảm nhận gì, có câu hỏi nào hay muốn chúc tui câu gì cho năm 2027 không? Ghi xuống bên dưới dán lên bảng rồi gửi cho tui đọc nha =)))';
const MAX_LEN = 600;

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const noteToText = (n: GuestNote) =>
  `💌 Lưu bút 2027 gửi Khôi\nCảm xúc: ${n.mood}\nLời nhắn: ${n.message || '(chỉ gửi cảm xúc thôi nè 🩷)'}\n— ${n.author} • ${formatDateVi(n.createdAt)}`;

function useToast() {
  const [msg, setMsg] = useState('');
  const timer = useRef<number | undefined>(undefined);
  const show = (m: string) => {
    setMsg(m);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(''), 2800);
  };
  return { msg, show };
}

function PhuongNote({
  note,
  rotate,
  fresh,
  onToast,
  onRemove,
}: {
  note: GuestNote;
  rotate: number;
  fresh: boolean;
  onToast: (m: string) => void;
  onRemove: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (fresh) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [fresh]);

  const copy = async () => {
    const ok = await copyText(noteToText(note));
    onToast(ok ? 'Đã chép! Dán vào Messenger/Zalo gửi Khôi nha 🩷' : 'Máy chưa cho chép, bà bấm giữ để copy tay nha 🥹');
  };

  const download = async () => {
    setBusy(true);
    try {
      const blob = await renderNotePng(note);
      downloadBlob(blob, `luu-but-2027-gui-khoi-${note.id.slice(0, 6)}.png`);
      onToast('Đã tải ảnh tờ note 📸 Gửi qua chat cho Khôi nha!');
    } catch {
      onToast('Tải ảnh chưa được, thử lại giúp tui nha 🥺');
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.article
      ref={ref}
      initial={fresh ? { opacity: 0, y: -32, scale: 1.06, rotate: rotate - 3 } : false}
      animate={{ opacity: 1, y: 0, scale: 1, rotate }}
      transition={{ type: 'spring', stiffness: 220, damping: 18 }}
      className="sticky-note pink overflow-hidden"
    >
      <PaperGrain opacity={0.04} />
      <span className="pin" aria-hidden />
      <div className="relative z-10">
        <span className="inline-block rounded-full bg-white/85 px-3 py-1 font-ui text-xs font-semibold text-[#be185d]">
          {note.mood}
        </span>
        {note.message && (
          <p className="mt-3 whitespace-pre-wrap break-words font-hand text-[15.5px] leading-relaxed text-[#461b30]">
            {note.message}
          </p>
        )}
        <p className="mt-3 text-right font-script text-2xl font-bold text-[#be185d]">— {note.author}</p>
        <p className="text-right font-ui text-[11px] text-[#9b5b78]">{formatDateVi(note.createdAt)}</p>
        <div className="mt-3.5 flex flex-col gap-2">
          <button type="button" onClick={copy} className="note-action inline-flex items-center justify-center gap-1.5">
            <Copy className="h-3.5 w-3.5" />
            <span>Chép lời nhắn gửi Khôi (Messenger/Zalo)</span>
          </button>
          <button
            type="button"
            onClick={download}
            disabled={busy}
            className="note-action inline-flex items-center justify-center gap-1.5"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>{busy ? 'Đang vẽ ảnh... ✨' : 'Tải ảnh tờ note kỷ niệm'}</span>
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="self-end font-ui text-[11px] font-medium text-[#9b5b78]/75 underline-offset-2 hover:underline"
          >
            Gỡ tờ này
          </button>
        </div>
      </div>
    </motion.article>
  );
}

export function Guestbook({ onBack }: { onBack: () => void }) {
  const [notes, setNotes] = useState<GuestNote[]>(loadLocalNotes);
  const [mood, setMood] = useState(MOODS[0]);
  const [message, setMessage] = useState('');
  const [freshId, setFreshId] = useState<string | null>(null);
  const toast = useToast();

  const update = (next: GuestNote[]) => {
    setNotes(next);
    saveLocalNotes(next);
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const note: GuestNote = {
      id: newId(),
      mood,
      message: message.trim().slice(0, MAX_LEN),
      author: 'Mỹ Phương',
      createdAt: new Date().toISOString(),
    };
    update([note, ...notes]);
    setFreshId(note.id);
    setMessage('');
    const rect = (e.currentTarget.querySelector('button[type=submit]') as HTMLElement | null)?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top : window.innerHeight / 2;
    burstNoteConfetti(x, y);
    fireworks.burstAt(x, Math.max(90, y - 80));
    emojiRain.spawn(x, y);
    toast.show('Đã ghim lên bảng lưu bút 📌');
    void syncNoteToRemote(note).then((r) => {
      if (r.ok) toast.show('Đã ghim & gửi bản sao cho Khôi ☁️🩷');
    });
  };

  return (
    <section className="mx-auto w-full max-w-5xl px-3 pb-20 pt-20 sm:px-6">
      <BlurFade className="text-center">
        <p className="font-ui text-xs font-medium uppercase tracking-[0.3em] text-blush/80">
          Bảng lưu bút giấy nhớ 2027
        </p>
        <h2 className="mt-2 font-serif text-4xl font-semibold italic text-paper sm:text-5xl">
          Góc nhắn lại cho Khôi 💌
        </h2>
      </BlurFade>

      <BlurFade delay={0.14} className="mt-8">
        <div data-no-sky className="pinboard-luxury overflow-hidden rounded-[28px] p-4 sm:p-8">
          <PaperGrain opacity={0.045} />

          <div className="relative z-10 grid gap-6 md:grid-cols-2 md:gap-8">
            <article className="sticky-note cream overflow-hidden" style={{ rotate: '-1.8deg' }}>
              <PaperGrain opacity={0.04} />
              <span className="pin gold" aria-hidden />
              <div className="relative z-10">
                <p className="font-ui text-[11px] font-semibold uppercase tracking-[0.22em] text-[#a16207]">
                  Note của Khôi 📝
                </p>
                <p className="mt-3 font-hand text-[16px] leading-[1.8] text-[#4a2e1f]">{KHOI_NOTE}</p>
                <p className="mt-4 text-right font-script text-3xl font-bold text-[#be185d]">— Khôi 🫶</p>
              </div>
            </article>

            <form onSubmit={submit} className="sticky-note white overflow-hidden" style={{ rotate: '1.3deg' }}>
              <PaperGrain opacity={0.04} />
              <span className="pin" aria-hidden />
              <div className="relative z-10">
                <p className="font-ui text-[11px] font-semibold uppercase tracking-[0.22em] text-[#be185d]">
                  Phương viết ở đây nè ✍️
                </p>

                <fieldset className="mt-3">
                  <legend className="font-ui text-xs font-semibold text-[#7a1846]">Chọn nhanh 1 cảm xúc:</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {MOODS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMood(m)}
                        aria-pressed={mood === m}
                        className={`mood-chip ${mood === m ? 'active' : ''}`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <label className="mt-4 block font-ui text-xs font-semibold text-[#7a1846]" htmlFor="gb-message">
                  Lời nhắn / lời chúc cho Khôi:
                </label>
                <textarea
                  id="gb-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, MAX_LEN))}
                  rows={4}
                  placeholder="Viết gì cũng được nha, tui đọc hết 🩷"
                  className="mt-2 w-full resize-none rounded-2xl border border-[#eab4cb] bg-white/95 px-4 py-3 font-hand text-[15.5px] leading-relaxed text-[#461b30] outline-none transition placeholder:text-[#c28ca6] focus:border-[#d9468f] focus:ring-4 focus:ring-[#d9468f]/12"
                />
                <div className="mt-1 text-right font-ui text-[11px] text-[#9c637e]">
                  {message.length}/{MAX_LEN}
                </div>

                <ShimmerButton type="submit" className="mt-2.5 w-full py-3 text-sm sm:text-base">
                  <Pin className="h-4 w-4 text-champagne" />
                  <span>Dán lên bảng lưu bút 📌</span>
                </ShimmerButton>
              </div>
            </form>
          </div>

          {notes.length > 0 && (
            <div className="relative z-10 mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {notes.map((n, i) => (
                <PhuongNote
                  key={n.id}
                  note={n}
                  rotate={[-2.2, 1.8, -1, 2.4, -1.6][i % 5]}
                  fresh={n.id === freshId}
                  onToast={toast.show}
                  onRemove={() => update(notes.filter((x) => x.id !== n.id))}
                />
              ))}
            </div>
          )}
        </div>
      </BlurFade>

      <div className="mt-8 text-center">
        <button
          type="button"
          data-no-sky
          onClick={onBack}
          className="font-ui text-sm font-medium text-champagne underline decoration-dotted underline-offset-4 transition hover:text-paper"
        >
          ↺ Xem lại 5 tấm bưu thiếp
        </button>
      </div>

      <div className={`toast ${toast.msg ? 'show' : ''}`} role="status">
        {toast.msg}
      </div>
    </section>
  );
}
