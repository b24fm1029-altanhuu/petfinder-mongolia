// Танилцуулга, нэвтрэх дэлгэцийн зураг. Бүгд гараар зурсан SVG тул хурдан ачаална, ямар ч дэлгэцэд тод харагдана.

/** Суугаа нохой. Тэг цэг нь толгойны төв, өндөр нь 150 орчим. */
const dog = `
<path d="M-46 122c-24 2-34-14-28-32" stroke="#C98F4E" stroke-width="13" stroke-linecap="round" fill="none"/>
<path d="M-44 128C-50 74-34 36 0 36s50 38 44 92c-1 8-8 12-16 12h-56c-8 0-15-4-16-12Z" fill="#D9A460"/>
<path d="M-20 60C-14 50 14 50 20 60c6 20 4 48-4 66h-32c-8-18-10-46-4-66Z" fill="#FBF3E4"/>
<rect x="-27" y="92" width="22" height="50" rx="11" fill="#E5B578"/><rect x="5" y="92" width="22" height="50" rx="11" fill="#E5B578"/>
<path d="M-40-22C-40-52-22-62 0-62s40 10 40 40c0 38-16 60-40 60s-40-22-40-60Z" fill="#E5B578"/>
<path d="M-9-61C-5-63 5-63 9-61 8-40 12-22 22-8c10 26-4 45-22 45S-32 18-22-8c10-14 14-32 13-53Z" fill="#FBF3E4"/>
<path d="M-30-54c-16-6-32 4-34 26-2 20 4 36 14 38 10 1 14-12 16-28 1-14 6-26 4-36Z" fill="#8A5630"/>
<path d="M30-54c16-6 32 4 34 26 2 20-4 36-14 38-10 1-14-12-16-28-1-14-6-26-4-36Z" fill="#8A5630"/>
<circle cx="-18" cy="-16" r="5.5" fill="#202824"/><circle cx="18" cy="-16" r="5.5" fill="#202824"/>
<circle cx="-16" cy="-18" r="1.8" fill="#fff"/><circle cx="20" cy="-18" r="1.8" fill="#fff"/>
<path d="M-7 20c0 14 14 14 14 0Z" fill="#E0776A"/>
<path d="M-15 12c3 9 12 9 15 1 3 8 12 8 15-1" stroke="#202824" stroke-width="3" stroke-linecap="round" fill="none"/>
<path d="M-10-1C-10-7 10-7 10-1 10 6 4 11 0 11S-10 6-10-1Z" fill="#202824"/>
<path d="M-32 34c18 13 46 13 64 0l3 9c-20 14-50 14-70 0Z" fill="#A93226"/><circle cx="0" cy="53" r="7.5" fill="#F2C879"/>`;

/** Суугаа муур. Тэг цэг нь толгойны төв. */
const cat = `
<path d="M36 112c30 4 38-22 24-40" stroke="#7C8B84" stroke-width="11" stroke-linecap="round" fill="none"/>
<path d="M-34 112C-40 66-26 30 0 30s40 36 34 82c-1 7-6 10-13 10h-42c-7 0-12-3-13-10Z" fill="#94A39B"/>
<path d="M-14 48c6-8 22-8 28 0 5 18 3 42-3 58h-22c-6-16-8-40-3-58Z" fill="#EEF2ED"/>
<rect x="-21" y="82" width="18" height="42" rx="9" fill="#A9B7B0"/><rect x="3" y="82" width="18" height="42" rx="9" fill="#A9B7B0"/>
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

/** Гэртээ хүрэх зам: уул, гэр, хүлээж буй нохой муур. 390 x 440, дээд талыг нь тайрч болно. */
export const WELCOME = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 440" preserveAspectRatio="xMidYMax slice">
<rect y="-600" width="390" height="1040" fill="#153D32"/>
<g fill="#F2C879"><circle cx="46" cy="92" r="2"/><circle cx="96" cy="46" r="1.6"/><circle cx="154" cy="104" r="1.6"/><circle cx="214" cy="38" r="2"/><circle cx="350" cy="150" r="2"/><circle cx="262" cy="112" r="1.5"/><circle cx="26" cy="168" r="1.5"/><circle cx="364" cy="40" r="1.6"/></g>
<circle cx="306" cy="86" r="30" fill="#F2C879"/><circle cx="294" cy="78" r="27" fill="#153D32"/>
<path d="M-10 250C30 214 60 176 92 176c30 0 44 40 74 40 34 0 52-62 96-62 46 0 84 66 140 88v200H-10Z" fill="#1E5142"/>
<path d="M-10 290c60-40 118-46 176-20s130 14 234-32v210H-10Z" fill="#2C6B57"/>
<path d="M-10 336c80-34 180-36 250-22s110 10 160-4v140H-10Z" fill="#4C8A73"/>
<path d="M-10 398c90-28 300-32 410-6v60H-10Z" fill="#6BA388"/>
<path d="M112 306c30 16 78 6 104 22 22 14-14 26-34 36" stroke="#FFF4DD" stroke-width="4" stroke-dasharray="1 11" stroke-linecap="round" fill="none"/>
<g transform="translate(86 306)">
<ellipse cx="0" cy="2" rx="62" ry="7" fill="#1E5142" opacity=".5"/>
<path d="M-52-34h104v30c0 5-24 8-52 8s-52-3-52-8Z" fill="#FBF7EC"/>
<path d="M-58-32C-40-50-20-62-12-64h24c8 2 28 14 46 32-20 7-96 7-116 0Z" fill="#EADFC8"/>
<path d="M-13-65c2-7 24-7 26 0-4 4-22 4-26 0Z" fill="#D7A45B"/>
<path d="M-52-22c30 6 74 6 104 0v5c-30 6-74 6-104 0Z" fill="#D7A45B"/>
<path d="M-12-26h24V4h-24Z" fill="#A93226"/><path d="M-8-22H8V0H-8Z" fill="#F2C879"/><path d="M0-22V0M-8-11H8" stroke="#A93226" stroke-width="2"/>
<path d="M34-60v-16" stroke="#EADFC8" stroke-width="5" stroke-linecap="round"/><path d="M35-86c-8-8 8-12 0-22" stroke="#C9D8CF" stroke-width="4" stroke-linecap="round" fill="none" opacity=".6"/></g>
<ellipse cx="238" cy="408" rx="118" ry="11" fill="#2C6B57" opacity=".45"/>
<g transform="translate(214 268) scale(.98)">${dog}</g><g transform="translate(306 304) scale(.84)">${cat}</g>
</svg>`;

/** Маягтын ирмэг дээгүүр өнгийх нохой, муур. 240 x 92, доод тал нь картад нийлнэ. */
export const PEEK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 92">
<g transform="translate(82 62)">${dog}</g><g transform="translate(180 58) scale(.94)">${cat}</g></svg>`;
