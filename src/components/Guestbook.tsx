import { useEffect, useRef, useState, type FormEvent } from 'react';
import { fireworks } from '../fx/fireworks';
import { emojiRain } from '../fx/emojiRain';
import { copyText, formatDateVi } from '../utils/clipboard';
import { downloadBlob, renderNotePng } from '../utils/noteImage';
import { loadLocalNotes, saveLocalNotes, syncNoteToRemote, type GuestNote } from '../utils/notesSync';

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

function PhuongNote({ note, rotate, fresh, onToast, onRemove }: { note: GuestNote; rotate: number; fresh: boolean; onToast: (m: string) => void; onRemove: () => void }) {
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
    <article ref={ref} className={`sticky-note pink ${fresh ? 'note-drop' : ''}`} style={{ rotate: `${rotate}deg` }}>
      <span className="pin" aria-hidden />
      <span className="inline-block rounded-full bg-white/80 px-3 py-1 font-round text-xs font-bold text-[#db2777]">{note.mood}</span>
      {note.message && <p className="mt-3 whitespace-pre-wrap break-words font-body text-[15px] leading-relaxed text-[#4a1230]">{note.message}</p>}
      <p className="mt-3 text-right font-script text-2xl text-[#be185d]">— {note.author}</p>
      <p className="text-right font-round text-[11px] text-[#9d4b73]">{formatDateVi(note.createdAt)}</p>
      <div className="mt-3 flex flex-col gap-2">
        <button type="button" onClick={copy} className="note-action">
          Chép lời nhắn gửi Khôi (Messenger/Zalo) 📋
        </button>
        <button type="button" onClick={download} disabled={busy} className="note-action">
          {busy ? 'Đang vẽ ảnh... ✨' : 'Tải ảnh tờ note kỷ niệm 📸'}
        </button>
        <button type="button" onClick={onRemove} className="self-end font-round text-[11px] font-semibold text-[#9d4b73]/70 underline-offset-2 hover:underline">
          Gỡ tờ này
        </button>
      </div>
    </article>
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
    fireworks.burstAt(x, Math.max(80, y - 60));
    emojiRain.spawn(x, y);
    toast.show('Đã ghim lên bảng lưu bút 📌');
    void syncNoteToRemote(note).then((r) => {
      if (r.ok) toast.show('Đã ghim & gửi bản sao cho Khôi ☁️🩷');
    });
  };

  return (
    <section className="mx-auto w-full max-w-5xl px-3 pb-20 pt-20 sm:px-6">
      <div className="fade-up text-center">
        <p className="font-round text-xs font-bold uppercase tracking-[0.3em] text-blush/85">Bảng lưu bút giấy nhớ 2027</p>
        <h2 className="mt-2 font-display text-4xl font-semibold italic text-paper sm:text-5xl">Góc nhắn lại cho Khôi 💌</h2>
      </div>

      <div data-no-sky className="cork-board fade-up mt-8 rounded-[28px] p-4 sm:p-8" style={{ animationDelay: '.15s' }}>
        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          <article className="sticky-note cream" style={{ rotate: '-2deg' }}>
            <span className="pin gold" aria-hidden />
            <p className="font-round text-xs font-bold uppercase tracking-widest text-[#b45309]">Note của Khôi 📝</p>
            <p className="mt-3 font-body text-[15px] leading-relaxed text-[#4a2a1a]">{KHOI_NOTE}</p>
            <p className="mt-3 text-right font-script text-2xl text-[#be185d]">— Khôi 🫶</p>
          </article>

          <form onSubmit={submit} className="sticky-note white" style={{ rotate: '1.5deg' }}>
            <span className="pin" aria-hidden />
            <p className="font-round text-xs font-bold uppercase tracking-widest text-[#db2777]">Phương viết ở đây nè ✍️</p>
            <fieldset className="mt-3">
              <legend className="font-round text-sm font-semibold text-[#7a1846]">Chọn nhanh 1 cảm xúc:</legend>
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
            <label className="mt-4 block font-round text-sm font-semibold text-[#7a1846]" htmlFor="gb-message">
              Lời nhắn / lời chúc cho Khôi:
            </label>
            <textarea
              id="gb-message"
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, MAX_LEN))}
              rows={4}
              placeholder="Viết gì cũng được nha, tui đọc hết 🩷"
              className="mt-2 w-full resize-none rounded-2xl border-2 border-[#f7b6d2] bg-white/90 px-4 py-3 font-body text-[15px] text-[#4a1230] outline-none transition placeholder:text-[#c58aa6] focus:border-magenta focus:ring-4 focus:ring-magenta/15"
            />
            <div className="mt-1 text-right font-round text-[11px] text-[#9d4b73]">
              {message.length}/{MAX_LEN}
            </div>
            <button type="submit" className="glow-button mt-2 w-full rounded-full px-6 py-3 font-round text-base font-bold text-white">
              Dán lên bảng lưu bút 📌
            </button>
          </form>
        </div>

        {notes.length > 0 && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {notes.map((n, i) => (
              <PhuongNote
                key={n.id}
                note={n}
                rotate={[-2.5, 2, -1, 2.8, -1.8][i % 5]}
                fresh={n.id === freshId}
                onToast={toast.show}
                onRemove={() => update(notes.filter((x) => x.id !== n.id))}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-8 text-center">
        <button type="button" data-no-sky onClick={onBack} className="font-round text-sm font-semibold text-champagne underline decoration-dotted underline-offset-4">
          ↺ Xem lại 5 tấm bưu thiếp
        </button>
      </div>

      <div className={`toast ${toast.msg ? 'show' : ''}`} role="status">
        {toast.msg}
      </div>
    </section>
  );
}
