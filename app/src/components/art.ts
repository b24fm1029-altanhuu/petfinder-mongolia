// Орох хэсгийн зураг. Бүгд гараар зурсан SVG тул хурдан ачаална, ямар ч дэлгэцэд тод харагдана.

/** Нохойн толгой, дуулгатай. Тэг цэг нь толгойны төв. */
const dogHead = `
<path d="M-40-22C-40-52-22-62 0-62s40 10 40 40c0 38-16 60-40 60s-40-22-40-60Z" fill="#E5B578"/>
<path d="M-9-61C-5-63 5-63 9-61 8-40 12-22 22-8c10 26-4 45-22 45S-32 18-22-8c10-14 14-32 13-53Z" fill="#FBF3E4"/>
<circle cx="-18" cy="-16" r="5.5" fill="#202824"/><circle cx="18" cy="-16" r="5.5" fill="#202824"/>
<circle cx="-16" cy="-18" r="1.8" fill="#fff"/><circle cx="20" cy="-18" r="1.8" fill="#fff"/>
<path d="M-7 20c0 14 14 14 14 0Z" fill="#E0776A"/>
<path d="M-15 12c3 9 12 9 15 1 3 8 12 8 15-1" stroke="#202824" stroke-width="3" stroke-linecap="round" fill="none"/>
<path d="M-10-1C-10-7 10-7 10-1 10 6 4 11 0 11S-10 6-10-1Z" fill="#202824"/>
<path d="M-42-24C-44-58-24-70 0-70s44 12 42 46c-22-11-62-11-84 0Z" fill="#1E5142"/><path d="M-42-24c22-11 62-11 84 0l1 7c-24-10-62-10-86 0Z" fill="#8CC36A"/>
<path d="M-8-69C-4-71 4-71 8-69l3 38c-8-2-14-2-22 0Z" fill="#8CC36A"/>
<path d="M-30-54c-16-6-32 4-34 26-2 20 4 36 14 38 10 1 14-12 16-28 1-14 6-26 4-36Z" fill="#8A5630"/>
<path d="M30-54c16-6 32 4 34 26 2 20-4 36-14 38-10 1-14-12-16-28-1-14-6-26-4-36Z" fill="#8A5630"/>`;

/** Муурын толгой. */
const catHead = `
<path d="M-36-16-34-54c0-5 5-6 8-3l18 17ZM36-16 34-54c0-5-5-6-8-3L8-40Z" fill="#94A39B"/>
<path d="M-29-28-28-45l12 11ZM29-28 28-45 16-34Z" fill="#E7B6A4"/>
<path d="M-40-4C-40-28-22-42 0-42S40-28 40-4 22 32 0 32-40 20-40-4Z" fill="#A9B7B0"/>
<path d="M-4-42h8l-1 15h-6ZM-18-39l7-2 2 12h-5ZM18-39l-7-2-2 12h5Z" fill="#7C8B84"/>
<ellipse cx="0" cy="14" rx="19" ry="13" fill="#EEF2ED"/>
<ellipse cx="-16" cy="-6" rx="6.5" ry="7.5" fill="#F2C879"/><ellipse cx="16" cy="-6" rx="6.5" ry="7.5" fill="#F2C879"/>
<ellipse cx="-16" cy="-6" rx="4" ry="6" fill="#202824"/><ellipse cx="16" cy="-6" rx="4" ry="6" fill="#202824"/>
<path d="M-5 6h10l-5 6Z" fill="#C9705F"/>
<path d="M0 12c-1 6-9 7-11 2M0 12c1 6 9 7 11 2" stroke="#202824" stroke-width="2.4" stroke-linecap="round" fill="none"/>
<path d="M-24 10l-20-4M-24 15l-20 3M24 10l20-4M24 15l20 3" stroke="#EEF2ED" stroke-width="2" stroke-linecap="round"/>`;

const wheel = (x: number) => `<g transform="translate(${x} 204)"><circle r="27" fill="#202824"/><circle r="15" fill="#AEBBB4"/><circle r="5" fill="#202824"/></g>`;

/** Амьтнаа гэрт нь хүргэж яваа мопедтой нохой, хайрцагт нь муур. Баруун тийш харсан, 280 x 240. */
export const RIDER = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 240">
<path d="M40 60C70 6 150-6 200 26s76 84 56 134-90 50-140 44S-4 140 40 60Z" fill="#CFE6B4"/>
<ellipse cx="146" cy="231" rx="118" ry="6" fill="#153D32" opacity=".18"/>
<g transform="translate(48 74) scale(.62)">${catHead}</g>
${wheel(66)}${wheel(220)}
<path d="M96 116C70 112 62 96 40 100c8 8 4 14-4 18 18 4 40 14 62 10Z" fill="#D9572B"/>
<path d="M100 170C92 128 100 104 122 100s42 12 42 40l-4 32Z" fill="#E5B578"/>
<path d="M100 150C96 122 104 106 122 104s38 8 40 34l-2 18c-18 8-44 6-60-6Z" fill="#2C6B57"/>
<path d="M140 160c22-4 40 2 42 16l2 26h-20l-4-20-34-2Z" fill="#E5B578"/><path d="M160 196h28c6 0 8 10 4 12h-32Z" fill="#8A5630"/>
<path d="M28 178c0-22 20-32 52-32h56c10 0 12 8 10 18l-6 40H98c-4-18-18-28-34-26-18 0-32 12-34 26-6-6-4-16-2-26Z" fill="#1E5142"/>
<path d="M44 168c18-10 50-12 80-10" stroke="#8CC36A" stroke-width="4" stroke-linecap="round" fill="none"/>
<path d="M62 146c6-10 80-12 86-2 2 6-2 8-8 8H68c-6 0-8-2-6-6Z" fill="#202824"/>
<path d="M126 200h52c10-24 8-52 14-84l16-2c6 28 10 40 26 58 6 8 2 14-6 12-18-4-30 6-34 22-1 6-4 8-10 8h-54c-8 0-10-12-4-14Z" fill="#1E5142"/>
<path d="M200 128c4 22 10 34 22 46" stroke="#8CC36A" stroke-width="4" stroke-linecap="round" fill="none"/>
<path d="M200 116l-8-18-16-4" stroke="#202824" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
<circle cx="211" cy="122" r="10" fill="#FFF4DD"/><path d="M194 92c2-10 14-14 20-6l-14 14Z" fill="#AEBBB4"/>
<path d="M124 118c14 14 32 6 50-16" stroke="#3A846B" stroke-width="16" stroke-linecap="round" fill="none"/><circle cx="177" cy="97" r="9" fill="#E5B578"/>
<rect x="10" y="88" width="76" height="60" rx="10" fill="#D7A45B"/><rect x="10" y="88" width="76" height="14" rx="7" fill="#F2C879"/>
<g transform="translate(48 124)" fill="#FBF3E4"><ellipse cx="-11" cy="-5" rx="3.4" ry="4.6"/><ellipse cx="-4" cy="-10" rx="3.4" ry="4.8"/><ellipse cx="4" cy="-10" rx="3.4" ry="4.8"/><ellipse cx="11" cy="-5" rx="3.4" ry="4.6"/><path d="M0-3c6 0 10 6 10 10 0 5-6 5-10 3-4 2-10 2-10-3 0-4 4-10 10-10Z"/></g>
<path d="M98 100c14 10 36 10 50 0l2 10c-16 10-38 10-54 0Z" fill="#D9572B"/>
<g transform="translate(126 66) scale(.84)">${dogHead}</g>
</svg>`;
