export interface GuestNote {
  id: string;
  mood: string;
  message: string;
  author: string;
  createdAt: string;
}

export type SyncResult = { ok: true } | { ok: false; skipped: true } | { ok: false; skipped: false; error: string };

const STORAGE_KEY = 'hny2027:guestbook-notes';

export function loadLocalNotes(): GuestNote[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as GuestNote[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalNotes(notes: GuestNote[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch {
    /* hết dung lượng / chế độ ẩn danh → bỏ qua */
  }
}

/**
 * Hook đồng bộ lời nhắn lên máy chủ (tùy chọn).
 *
 * Chỉ cần đặt biến môi trường `VITE_NOTES_API_URL` (vd trên Vercel → Settings →
 * Environment Variables) trỏ tới Google Apps Script Web App hoặc API bất kỳ nhận POST JSON.
 * Không đặt biến → hàm bỏ qua êm, web vẫn chạy bình thường với localStorage.
 *
 * Ví dụ Google Apps Script (Deploy → Web app → Anyone):
 *   function doPost(e) {
 *     const note = JSON.parse(e.postData.contents);
 *     SpreadsheetApp.getActive().getSheets()[0]
 *       .appendRow([note.createdAt, note.author, note.mood, note.message]);
 *     return ContentService.createTextOutput('ok');
 *   }
 */
export async function syncNoteToRemote(note: GuestNote): Promise<SyncResult> {
  const url = import.meta.env.VITE_NOTES_API_URL?.trim();
  if (!url) return { ok: false, skipped: true };

  // text/plain → "simple request", không bị CORS preflight (hợp với Apps Script)
  const init: RequestInit = {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(note),
  };
  try {
    const res = await fetch(url, init);
    return res.ok ? { ok: true } : { ok: false, skipped: false, error: `HTTP ${res.status}` };
  } catch {
    try {
      // endpoint không trả header CORS → gửi dạng no-cors (không đọc được phản hồi)
      await fetch(url, { ...init, mode: 'no-cors' });
      return { ok: true };
    } catch (err) {
      return { ok: false, skipped: false, error: err instanceof Error ? err.message : String(err) };
    }
  }
}
