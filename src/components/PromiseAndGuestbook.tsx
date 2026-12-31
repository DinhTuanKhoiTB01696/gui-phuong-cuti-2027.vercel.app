import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { motion } from 'framer-motion';
import { Camera, Copy, Pin, Sparkles } from 'lucide-react';
import { burstCelebrationConfetti, burstNoteConfetti } from '../fx/confetti';
import { emojiRain } from '../fx/emojiRain';
import { copyText, formatDateVi } from '../utils/clipboard';
import { downloadBlob, renderNotePng } from '../utils/noteImage';
import { loadLocalNotes, saveLocalNotes, syncNoteToRemote, type GuestNote } from '../utils/notesSync';
import { PaperGrain } from './ui/PaperGrain';
import { ShimmerButton } from './ui/ShimmerButton';

const ACCEPT_KEY = 'hny2027:accepted';
const MOODS = ['Cười xỉu vì thiệp sến 😂', 'Cảm động nhẹ 🥹', 'Chốt kèo đi chơi xa ✈️', 'Chúc năm mới Khôi 🫶'];
const KHOI_NOTE =
  'Đọc xong mấy dòng này rồi, bà có cảm nhận gì, có câu hỏi nào hay muốn chúc tui câu gì cho năm 2027 không? Ghi xuống bên dưới dán lên bảng rồi gửi cho tui đọc nha =)))';
const TEASES = [
  'Ấy khoan suy nghĩ gì nữa =)))',
  'Bấm nút màu hồng kìa bà ơi',
  'Nút này đang bảo trì nha 🛠️',
  'Hông có đường lui đâu 🥺',
  'Suy nghĩ chi mệt, chốt luôn đi 🩷',
];
const MAX_LEN = 600;

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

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
  fresh,
  onToast,
  onRemove,
}: {
  note: GuestNote;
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
      initial={fresh ? { opacity: 0, y: -22, scale: 1.03 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 240, damping: 20 }}
      className="sticky-note pink overflow-hidden"
    >
      <PaperGrain opacity={0.04} />
      <span className="pin" aria-hidden />
      <div className="relative z-10">
        <span className="inline-block rounded-full bg-white/85 px-3 py-1 font-ui text-xs font-semibold text-[#9d174d]">
          {note.mood}
        </span>
        {note.message && (
          <p className="mt-3 whitespace-pre-wrap break-words font-hand text-[15.5px] leading-relaxed text-[#421c2e]">
            {note.message}
          </p>
        )}
        <p className="mt-3 text-right font-script text-2xl font-bold text-[#b82266]">— {note.author}</p>
        <p className="text-right font-ui text-[11px] text-[#955874]">{formatDateVi(note.createdAt)}</p>
        <div className="mt-3 flex flex-col gap-2">
          <button type="button" onClick={copy} className="note-action inline-flex items-center justify-center gap-1.5">
            <Copy className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>Chép lời nhắn gửi Khôi (Messenger/Zalo)</span>
          </button>
          <button
            type="button"
            onClick={download}
            disabled={busy}
            className="note-action inline-flex items-center justify-center gap-1.5"
          >
            <Camera className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>{busy ? 'Đang vẽ ảnh...' : 'Tải ảnh tờ note kỷ niệm'}</span>
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="self-end font-ui text-[11px] font-medium text-[#955874]/80 underline-offset-2 hover:underline"
          >
            Gỡ tờ này
          </button>
        </div>
      </div>
    </motion.article>
  );
}

interface PromiseAndGuestbookProps {
  onOpenFinale: () => void;
  onCelebrate3D: () => void;
}

/** Mục 3: Chốt Kèo 2027 (nút chạy né) + Bảng Lưu Bút Giấy Nhớ + Nút mở Grand Finale */
export function PromiseAndGuestbook({ onOpenFinale, onCelebrate3D }: PromiseAndGuestbookProps) {
  const [accepted, setAccepted] = useState(() => {
    try {
      return localStorage.getItem(ACCEPT_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [justAccepted, setJustAccepted] = useState(false);

  const [dodgePos, setDodgePos] = useState({ x: 0, y: 0 });
  const [tease, setTease] = useState('');
  const dodgeCount = useRef(0);
  const lastDodge = useRef(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const [notes, setNotes] = useState<GuestNote[]>(loadLocalNotes);
  const [mood, setMood] = useState(MOODS[0]);
  const [message, setMessage] = useState('');
  const [freshId, setFreshId] = useState<string | null>(null);
  const toast = useToast();

  const updateNotes = (next: GuestNote[]) => {
    setNotes(next);
    saveLocalNotes(next);
  };

  const dodge = () => {
    const now = Date.now();
    if (now - lastDodge.current < 150) return;
    lastDodge.current = now;
    const width = boxRef.current?.clientWidth ?? 280;
    const rx = Math.max(54, Math.min(130, width * 0.28));
    const ry = 36;
    setDodgePos((p) => {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 8; tries++) {
        x = (Math.random() * 2 - 1) * rx;
        y = (Math.random() * 2 - 1) * ry;
        if (Math.hypot(x - p.x, y - p.y) >= 48) break;
      }
      return { x, y };
    });
    setTease(TEASES[dodgeCount.current++ % TEASES.length]);
  };

  const onDodgeEnter = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse') dodge();
  };

  const onDodgeDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse') {
      e.preventDefault();
      dodge();
    }
  };

  const accept = () => {
    setAccepted(true);
    setJustAccepted(true);
    try {
      localStorage.setItem(ACCEPT_KEY, '1');
    } catch {
      /* ignore */
    }
    burstCelebrationConfetti();
    onCelebrate3D();
    emojiRain.rain();
    toast.show('Đã chốt đơn đồng hành 2027 🫶');
  };

  const submitNote = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const note: GuestNote = {
      id: newId(),
      mood,
      message: message.trim().slice(0, MAX_LEN),
      author: 'Mỹ Phương',
      createdAt: new Date().toISOString(),
    };
    updateNotes([note, ...notes]);
    setFreshId(note.id);
    setMessage('');
    const rect = (e.currentTarget.querySelector('button[type=submit]') as HTMLElement | null)?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top : window.innerHeight / 2;
    burstNoteConfetti(x, y);
    emojiRain.spawn(x, y);
    toast.show('Đã ghim lên bảng lưu bút 📌');
    void syncNoteToRemote(note).then((r) => {
      if (r.ok) toast.show('Đã ghim & gửi bản sao cho Khôi ☁️🩷');
    });
  };

  const unlockedFinale = accepted || notes.length > 0;

  return (
    <div data-no-sky className="mx-auto w-full max-w-4xl space-y-6">
      {/* Khối 1: Chốt kèo 2027 */}
      <section className="paper-card relative overflow-hidden rounded-[24px] p-6 text-center text-ink sm:p-8">
        <PaperGrain opacity={0.045} />
        <div className="relative z-10 mx-auto max-w-xl">
          <h2 className="pb-1 font-serif text-3xl font-semibold italic leading-[1.2] text-[#7a1846] sm:text-4xl">
            Chốt kèo 2027 nha người đẹp?
          </h2>
          <p className="mt-2 font-hand text-base leading-relaxed text-[#4b2337] sm:text-[17px]">
            Đọc hết mấy dòng sến này rồi… Năm 2027 tiếp tục đồng hành & đi chơi cùng tui tiếp nha? 🥺🩷
          </p>

          {accepted ? (
            <div className="mt-5 flex flex-col items-center gap-3">
              <motion.div
                initial={justAccepted ? { opacity: 0, scale: 2.1, rotate: -14 } : { opacity: 1, scale: 1, rotate: -4 }}
                animate={{ opacity: 1, scale: 1, rotate: -4 }}
                transition={{ type: 'spring', stiffness: 280, damping: 16 }}
                className="approve-stamp"
              >
                ĐÃ DUYỆT ĐỒNG HÀNH 2027 🫶
              </motion.div>
              <p className="font-hand text-sm font-medium text-[#8b184a]">
                Hẹn bà một năm 2027 thật bình an và nhiều chuyến đi vui nha!
              </p>
            </div>
          ) : (
            <div ref={boxRef} className="relative mt-6 flex min-h-[118px] w-full flex-col items-center">
              <div className="relative flex flex-wrap items-center justify-center gap-3.5">
                <ShimmerButton onClick={accept} className="whitespace-nowrap px-7 py-3 text-sm sm:text-base">
                  Chốt đơn liền 🩷
                </ShimmerButton>
                <motion.button
                  type="button"
                  onPointerEnter={onDodgeEnter}
                  onPointerDown={onDodgeDown}
                  onClick={dodge}
                  animate={{ x: dodgePos.x, y: dodgePos.y }}
                  transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                  className="whitespace-nowrap rounded-full border border-[#d99ab6] bg-white px-5 py-2.5 font-ui text-sm font-medium text-[#7c3556] shadow-sm"
                >
                  Để suy nghĩ...
                </motion.button>
              </div>
              <p className="mt-5 min-h-[1.4rem] font-hand text-sm font-semibold text-[#b82266]" aria-live="polite">
                {tease}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Khối 2: Bảng Lưu Bút Giấy Nhớ */}
      <section className="paper-card relative overflow-hidden rounded-[24px] p-5 text-ink sm:p-8">
        <PaperGrain opacity={0.045} />
        <div className="relative z-10">
          <h3 className="pb-1 font-serif text-2xl font-semibold italic leading-[1.2] text-[#7a1846] sm:text-3xl">
            Góc nhắn lại cho Khôi 💌
          </h3>

          <div className="mt-5 grid gap-6 md:grid-cols-2">
            <article className="sticky-note cream overflow-hidden">
              <PaperGrain opacity={0.04} />
              <span className="pin gold" aria-hidden />
              <div className="relative z-10">
                <p className="font-ui text-xs font-semibold text-[#9a5514]">Note của Khôi</p>
                <p className="mt-2.5 font-hand text-[15.5px] leading-[1.78] text-[#4a2e1f]">{KHOI_NOTE}</p>
                <p className="mt-3 text-right font-script text-2xl font-bold text-[#b82266]">— Khôi 🫶</p>
              </div>
            </article>

            <form onSubmit={submitNote} className="sticky-note white overflow-hidden">
              <PaperGrain opacity={0.04} />
              <span className="pin" aria-hidden />
              <div className="relative z-10">
                <fieldset>
                  <legend className="font-ui text-xs font-semibold text-[#7a1846]">Chọn nhanh cảm xúc</legend>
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
                  Lời nhắn hoặc lời chúc gửi Khôi
                </label>
                <textarea
                  id="gb-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, MAX_LEN))}
                  rows={3}
                  placeholder="Viết gì cũng được nha, tui đọc hết 🩷"
                  className="mt-1.5 w-full resize-none rounded-xl border border-[#dfb1c6] bg-white px-3.5 py-2.5 font-hand text-[15px] leading-relaxed text-[#401d2f] outline-none transition placeholder:text-[#9c6882] focus:border-[#a9245d] focus:ring-3 focus:ring-[#a9245d]/15"
                />
                <div className="mt-1 text-right font-ui text-[11px] text-[#8d5771]">
                  {message.length}/{MAX_LEN}
                </div>

                <ShimmerButton type="submit" className="mt-2 w-full whitespace-nowrap py-2.5 text-sm">
                  <Pin className="h-4 w-4 text-champagne" strokeWidth={1.8} />
                  <span>Dán lên bảng lưu bút 📌</span>
                </ShimmerButton>
              </div>
            </form>
          </div>

          {notes.length > 0 && (
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {notes.map((n) => (
                <PhuongNote
                  key={n.id}
                  note={n}
                  fresh={n.id === freshId}
                  onToast={toast.show}
                  onRemove={() => updateNotes(notes.filter((x) => x.id !== n.id))}
                />
              ))}
            </div>
          )}

          {/* Nút chuyển sang Grand Finale sau khi chốt kèo hoặc ghim note */}
          {unlockedFinale && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mt-7 flex justify-center border-t border-dashed border-[#ddb4c7] pt-6"
            >
              <ShimmerButton onClick={onOpenFinale} className="whitespace-nowrap px-7 py-3.5 text-sm sm:text-base">
                <Sparkles className="h-4 w-4 text-champagne" strokeWidth={1.8} />
                <span>Xem món quà ánh sáng dành riêng cho bà ✨</span>
              </ShimmerButton>
            </motion.div>
          )}
        </div>
      </section>

      <div className={`toast ${toast.msg ? 'show' : ''}`} role="status">
        {toast.msg}
      </div>
    </div>
  );
}
