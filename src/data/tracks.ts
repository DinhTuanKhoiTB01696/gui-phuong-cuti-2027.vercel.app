export type DemoFeel = 'soft' | 'bright' | 'bouncy';

/** Giai điệu piano Web Audio dùng làm bản demo khi chưa có file nhạc thật */
export interface DemoSong {
  bpm: number;
  /** 4 hợp âm (MIDI) lặp lại theo vòng */
  chords: number[][];
  feel: DemoFeel;
  seed: number;
}

export interface Track {
  id: string;
  title: string;
  src: string;
  tag: string;
  demo: DemoSong;
}

export const TRACKS: Track[] = [
  {
    id: 'new-years-day',
    title: "New Year's Day — Taylor Swift",
    src: '/music/new-years-day.m4a',
    tag: 'Âu Mỹ • Ấm áp đầu năm',
    demo: { bpm: 72, feel: 'soft', seed: 3, chords: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]] },
  },
  {
    id: 'golden-hour',
    title: 'Golden Hour — JVKE',
    src: '/music/golden-hour.m4a',
    tag: 'Âu Mỹ • Hợp pháo hoa',
    demo: { bpm: 88, feel: 'bright', seed: 7, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]] },
  },
  {
    id: 'lover',
    title: 'Lover — Taylor Swift',
    src: '/music/lover.m4a',
    tag: 'Âu Mỹ • Ngọt ngào tông hồng',
    demo: { bpm: 68, feel: 'soft', seed: 11, chords: [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]] },
  },
  {
    id: 'mot-nam-moi-binh-an',
    title: 'Một Năm Mới Bình An (Piano)',
    src: '/music/mot-nam-moi-binh-an.m4a',
    tag: 'Nhạc Việt • Bình an',
    demo: { bpm: 76, feel: 'soft', seed: 5, chords: [[53, 57, 60], [48, 52, 55], [50, 53, 57], [46, 50, 53]] },
  },
  {
    id: 'bat-tinh-yeu-len',
    title: 'Bật Tình Yêu Lên — Tăng Duy Tân & Hòa Minzy',
    src: '/music/bat-tinh-yeu-len.m4a',
    tag: 'Nhạc Việt • Vui nhộn',
    demo: { bpm: 116, feel: 'bouncy', seed: 13, chords: [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]] },
  },
  {
    id: 'co-em',
    title: 'Có Em — Madihu ft. Low G',
    src: '/music/co-em.m4a',
    tag: 'Nhạc Việt • Chill nhẹ',
    demo: { bpm: 80, feel: 'bright', seed: 17, chords: [[50, 54, 57, 61], [47, 50, 54, 57], [43, 47, 50, 54], [45, 49, 52, 57]] },
  },
];
