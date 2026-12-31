export interface CardVerse {
  quote: string;
  source: string;
  lead: string;
}

export interface Postcard {
  no: number;
  /** Ảnh nền hoa lá/pháo hoa thật ở mặt trước (xen kẽ roses & fireworks) */
  frontBg: string;
  /** Mặt trước — phong cách Thiệp Sến */
  front: {
    flourish: string;
    title: string;
    lines: string[];
  };
  /** Mặt sau — bưu thiếp POST CARD viết tay. Dùng **...** để tô bút nhớ hồng */
  back: {
    heading: string;
    paragraphs: string[];
    verse?: CardVerse;
  };
  image: string;
  imageFile: string;
  photoCaption: string;
  /** Tấm chốt kèo có 2 nút tương tác */
  interactive?: boolean;
}

export const POSTCARDS: Postcard[] = [
  {
    no: 1,
    frontBg: '/art/card-bg-roses.jpg',
    front: {
      flourish: 'Happy New Year 2027',
      title: 'Năm Mới Tới Rồi!',
      lines: [
        'Hôm nay năm mới tới rồi',
        'Bồi hồi tui kể chuyện cười Noel',
        'Đưa người đẹp ghé nhà thờ',
        "Ai nhìn cũng hỏi: 'Ủa là thiệt hông?!' 🌹✨",
      ],
    },
    back: {
      heading: 'Đêm Noel “Peak Nhất” 2026',
      paragraphs: [
        'Chắc bà không biết đâu, Noel vừa rồi là **lần đầu tiên trong đời tui chở một người con gái đi lễ, đi thử ẩm thực nhà thờ và đón Giáng Sinh cùng nhau** đó. Với tui, đó thiệt sự là kỷ niệm đỉnh nhất năm qua, vui tới mức không biết diễn tả sao luôn. Lúc đưa bà về, mọi người quanh nhà thờ ai cũng siêu bất ngờ khi thấy tui "về đích" trước cả ông bạn tui luôn =)))). Mấy đứa nhỏ còn không tin, cứ hỏi đi hỏi lại rồi **khen bà xinh quá trời** — nghe mà lòng tui tự hào ghê á 🫶.',
      ],
    },
    image: '/images/ny-01.jpg',
    imageFile: 'ny-01.jpg',
    photoCaption: 'Noel 2026 • đỉnh nhất năm',
  },
  {
    no: 2,
    frontBg: '/art/card-bg-fireworks.jpg',
    front: {
      flourish: 'Happy New Year 2027',
      title: 'BÁO CÁO TỔNG KẾT 2026',
      lines: ['Chạy đủ 100% KPI ✅', 'Biến số dễ thương nhất tháng 12:', 'Gặp được Nguyễn Mỹ Phương 💖🦋'],
    },
    back: {
      heading: '1 Tháng Trôi Nhanh & Thay Đổi Vì Bà',
      paragraphs: [
        'Tính ra tui với bà mới quen nhau có **đúng 1 tháng** thôi mà thấy trôi nhanh thật sự — ngoảnh đi ngoảnh lại đã hết năm rồi. Năm 2026 tui không còn gì luyến tiếc hết, mấy mục tiêu đặt ra coi như **chạy đủ KPI gòi hehehe**.',
        'Từ mấy lần vu vơ nhắn tin đá note nhau thôi mà gặp được bà tự nhiên tui thấy mình vui hơn hẳn, tự tin hơn, chịu khó **từ bỏ những thói quen xấu** và học được cách **quan tâm, chăm sóc người mình thương** đàng hoàng hơn. Trải nghiệm đỉnh nhất trần đời của tui luôn 💗.',
      ],
    },
    image: '/images/ny-02.jpg',
    imageFile: 'ny-02.jpg',
    photoCaption: 'Tháng 12 • biến số dễ thương',
  },
  {
    no: 3,
    frontBg: '/art/card-bg-roses.jpg',
    front: {
      flourish: 'Happy New Year 2027',
      title: 'CHÚC NĂM MỚI 2027',
      lines: [
        'Một bầu trời sức khỏe',
        'Một biển cả niềm vui',
        'Một đại dương bình an',
        'Và một chuyến đi chơi xa chỉ có hai ta 🩷✈️',
      ],
    },
    back: {
      heading: 'Ước Mơ 2027: Đi Một Nơi Thật Xa',
      paragraphs: [
        'Không hiểu sao từ lúc quen bà, trong đầu tui lúc nào cũng muốn dắt bà đi khắp nơi hết á =)))).',
        'Bước sang **2027**, ngoài việc mong bà luôn nhẹ đầu, ăn ngon ngủ kỹ và tự tin mua mọi món màu hồng bà thích, tui còn có một mong ước nhỏ xíu: tụi mình sẽ cùng nhau **đi chơi một nơi thật xa, nơi chỉ có hai đứa thôi**, tạm gác hết mệt mỏi để tận hưởng bình yên bên nhau nha 🫶.',
      ],
    },
    image: '/images/ny-03.jpg',
    imageFile: 'ny-03.jpg',
    photoCaption: '2027 • đi thật xa nha',
  },
  {
    no: 4,
    frontBg: '/art/card-bg-fireworks.jpg',
    front: {
      flourish: 'Hồng Ân Đầu Năm 2027',
      title: '2027 AN LÀNH • HỒNG ÂN',
      lines: ['Nguyện xin Chúa luôn gìn giữ', '& ban thật nhiều bình an', 'cho Nguyễn Mỹ Phương 🤍✨'],
    },
    back: {
      heading: 'Lời Chúa Ngày Đầu Năm 01/01',
      verse: {
        quote:
          'Nguyện Đức Chúa chúc lành và gìn giữ con! Nguyện Đức Chúa tươi nét mặt nhìn đến con và dủ lòng thương con! Nguyện Đức Chúa ghé mắt nhìn và ban bình an cho con!',
        source: 'Sách Dân Số (Ds 6,24-26)',
        lead: '“Mọi sự Người làm ra đều tốt đẹp đúng thời đúng buổi.” (Gv 3,11)',
      },
      paragraphs: [
        'Tui tin việc gặp được bà cuối năm vừa qua là **sự sắp đặt thật đẹp của Chúa**. Sang năm mới 2027, tui xin tạ ơn Chúa và cầu chúc **Nguyễn Mỹ Phương** cùng gia đình luôn mạnh khỏe, **bình an trong tâm hồn** và mọi dự định đều được Chúa chúc lành. Amen 🤍.',
      ],
    },
    image: '/images/ny-04.jpg',
    imageFile: 'ny-04.jpg',
    photoCaption: 'Hồng ân • bình an 2027',
  },
  {
    no: 5,
    frontBg: '/art/card-bg-roses.jpg',
    front: {
      flourish: 'Happy New Year 2027',
      title: 'CHỐT KÈO 2027',
      lines: ['Đọc hết mấy tấm thiệp sến này rồi...', 'Năm 2027 tiếp tục đồng hành', '& đi chơi cùng tui tiếp nha người đẹp? 🥺🩷'],
    },
    back: {
      heading: 'Chốt Kèo 2027 Nha Người Đẹp',
      paragraphs: [
        'Tấm cuối rồi nè. Cảm ơn bà đã kiên nhẫn đọc hết **mấy dòng sến súa của tui** =)))). Năm 2027 tui chỉ mong được tiếp tục **đồng hành, đi chơi và làm bà cười thật nhiều**.',
        'Giờ trả lời giùm tui câu này nha: *Đọc hết mấy tấm thiệp sến này rồi... Năm 2027 tiếp tục đồng hành & đi chơi cùng tui tiếp nha người đẹp? 🥺🩷*',
      ],
    },
    image: '/images/ny-05.jpg',
    imageFile: 'ny-05.jpg',
    photoCaption: 'Chốt đơn 2027 🫶',
    interactive: true,
  },
];
