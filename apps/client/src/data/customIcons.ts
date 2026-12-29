/**
 * Built-in curated Bluey-inspired flat 2D SVG stickers for custom user-added words.
 * Works 100% offline with crisp vector clarity on every Retina screen.
 */

export interface CustomStickerIcon {
  id: string;
  label: string;
  suggestedWord: string;
  suggestedPhrase: string;
  svgInner: string;
}

const S = 'stroke="#384C63" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"';

export const CUSTOM_STICKER_ICONS: CustomStickerIcon[] = [
  {
    id: 'panda',
    label: '熊猫',
    suggestedWord: 'PANDA',
    suggestedPhrase: 'A cute little panda!',
    svgInner: `<circle cx="28" cy="28" r="12" fill="#384C63"/><circle cx="72" cy="28" r="12" fill="#384C63"/><circle cx="50" cy="54" r="32" fill="#FFFFFF" ${S}/><ellipse cx="38" cy="50" rx="8" ry="10" fill="#384C63"/><ellipse cx="62" cy="50" rx="8" ry="10" fill="#384C63"/><circle cx="38" cy="48" r="3" fill="#FFFFFF"/><circle cx="62" cy="48" r="3" fill="#FFFFFF"/><ellipse cx="50" cy="60" rx="5" ry="3.5" fill="#384C63"/><path d="M44 67Q50 72 56 67" fill="none" ${S}/><circle cx="28" cy="62" r="5" fill="#FFB4C8"/><circle cx="72" cy="62" r="5" fill="#FFB4C8"/>`,
  },
  {
    id: 'bunny',
    label: '小兔',
    suggestedWord: 'BUNNY',
    suggestedPhrase: 'A soft fluffy bunny!',
    svgInner: `<ellipse cx="38" cy="26" rx="9" ry="22" fill="#FFFFFF" ${S}/><ellipse cx="62" cy="26" rx="9" ry="22" fill="#FFFFFF" ${S}/><ellipse cx="38" cy="27" rx="4.5" ry="14" fill="#FFB8CE"/><ellipse cx="62" cy="27" rx="4.5" ry="14" fill="#FFB8CE"/><circle cx="50" cy="60" r="28" fill="#FFFFFF" ${S}/><circle cx="40" cy="56" r="3.8" fill="#384C63"/><circle cx="60" cy="56" r="3.8" fill="#384C63"/><ellipse cx="50" cy="63" rx="4.5" ry="3" fill="#FF85A2"/><path d="M45 69Q50 74 55 69" fill="none" ${S}/><circle cx="31" cy="64" r="5" fill="#FFC4D6"/><circle cx="69" cy="64" r="5" fill="#FFC4D6"/>`,
  },
  {
    id: 'fish',
    label: '小鱼',
    suggestedWord: 'FISH',
    suggestedPhrase: 'A happy little fish!',
    svgInner: `<path d="M74 50L92 34V66Z" fill="#5CC5FF" ${S}/><ellipse cx="46" cy="50" rx="30" ry="22" fill="#70D2FF" ${S}/><path d="M44 28Q54 16 62 31" fill="#FFD152" ${S}/><path d="M48 72Q56 82 62 69" fill="#FFD152" ${S}/><circle cx="32" cy="46" r="5" fill="#FFFFFF" ${S}/><circle cx="31" cy="46" r="2.2" fill="#384C63"/><path d="M22 56Q28 61 34 56" fill="none" ${S}/><path d="M52 38Q58 50 52 62" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>`,
  },
  {
    id: 'frog',
    label: '青蛙',
    suggestedWord: 'FROG',
    suggestedPhrase: 'A friendly green frog!',
    svgInner: `<circle cx="33" cy="34" r="13" fill="#72D665" ${S}/><circle cx="67" cy="34" r="13" fill="#72D665" ${S}/><ellipse cx="50" cy="58" rx="34" ry="25" fill="#72D665" ${S}/><ellipse cx="50" cy="66" rx="22" ry="13" fill="#CFF5BE"/><circle cx="33" cy="34" r="6" fill="#FFFFFF"/><circle cx="67" cy="34" r="6" fill="#FFFFFF"/><circle cx="34" cy="34" r="3" fill="#384C63"/><circle cx="66" cy="34" r="3" fill="#384C63"/><path d="M36 58Q50 68 64 58" fill="none" ${S}/><circle cx="28" cy="56" r="4.5" fill="#FFB3C6"/><circle cx="72" cy="56" r="4.5" fill="#FFB3C6"/>`,
  },
  {
    id: 'lion',
    label: '狮子',
    suggestedWord: 'LION',
    suggestedPhrase: 'A brave little lion!',
    svgInner: `<circle cx="50" cy="52" r="36" fill="#F59E31" ${S}/><circle cx="27" cy="30" r="9" fill="#FFD470" ${S}/><circle cx="73" cy="30" r="9" fill="#FFD470" ${S}/><circle cx="50" cy="54" r="24" fill="#FFE08C" ${S}/><circle cx="41" cy="50" r="3.6" fill="#384C63"/><circle cx="59" cy="50" r="3.6" fill="#384C63"/><path d="M46 57L54 57L50 62Z" fill="#D96B27"/><path d="M44 66Q50 71 56 66" fill="none" ${S}/>`,
  },
  {
    id: 'butterfly',
    label: '蝴蝶',
    suggestedWord: 'BUTTERFLY',
    suggestedPhrase: 'A pretty butterfly!',
    svgInner: `<circle cx="31" cy="40" r="18" fill="#FF9ED2" ${S}/><circle cx="69" cy="40" r="18" fill="#FF9ED2" ${S}/><circle cx="34" cy="64" r="14" fill="#9FD8FF" ${S}/><circle cx="66" cy="64" r="14" fill="#9FD8FF" ${S}/><circle cx="31" cy="40" r="7" fill="#FFE57F"/><circle cx="69" cy="40" r="7" fill="#FFE57F"/><rect x="44" y="30" width="12" height="44" rx="6" fill="#6E5D8E" ${S}/><path d="M46 30Q40 16 33 18M54 30Q60 16 67 18" fill="none" ${S}/>`,
  },
  {
    id: 'owl',
    label: '猫头鹰',
    suggestedWord: 'OWL',
    suggestedPhrase: 'A wise little owl!',
    svgInner: `<ellipse cx="50" cy="56" rx="30" ry="32" fill="#A57CE8" ${S}/><path d="M26 32L32 18L42 28M74 32L68 18L58 28" fill="#A57CE8" ${S}/><ellipse cx="50" cy="68" rx="18" ry="15" fill="#E9DDFF"/><circle cx="39" cy="46" r="11" fill="#FFFFFF" ${S}/><circle cx="61" cy="46" r="11" fill="#FFFFFF" ${S}/><circle cx="39" cy="46" r="4.5" fill="#384C63"/><circle cx="61" cy="46" r="4.5" fill="#384C63"/><path d="M46 54L54 54L50 61Z" fill="#FFB732" ${S}/>`,
  },
  {
    id: 'whale',
    label: '鲸鱼',
    suggestedWord: 'WHALE',
    suggestedPhrase: 'A big friendly whale!',
    svgInner: `<path d="M50 26V14M50 16Q40 10 35 16M50 16Q60 10 65 16" fill="none" stroke="#53B0FB" stroke-width="4" stroke-linecap="round"/><path d="M18 58C18 38 34 30 56 30C74 30 82 42 82 56C82 68 70 74 50 74C28 74 18 68 18 58Z" fill="#59B2FF" ${S}/><path d="M78 50L92 38L90 54L92 64Z" fill="#59B2FF" ${S}/><path d="M22 62Q46 66 64 62Q52 74 30 72Z" fill="#DDF2FF"/><circle cx="34" cy="50" r="3.8" fill="#384C63"/><path d="M24 58Q30 62 37 59" fill="none" ${S}/>`,
  },
  {
    id: 'mama',
    label: '妈妈',
    suggestedWord: 'MAMA',
    suggestedPhrase: 'I love my mama!',
    svgInner: `<path d="M20 56C20 26 32 16 50 16C68 16 80 26 80 56C80 72 72 80 62 80H38C28 80 20 72 20 56Z" fill="#6F4A39" ${S}/><circle cx="50" cy="52" r="24" fill="#FFE0C2" ${S}/><path d="M28 44Q40 28 50 32Q60 28 72 44" fill="#6F4A39" ${S}/><circle cx="42" cy="52" r="3.4" fill="#384C63"/><circle cx="58" cy="52" r="3.4" fill="#384C63"/><path d="M43 62Q50 68 57 62" fill="none" ${S}/><circle cx="34" cy="58" r="4.5" fill="#FFABC0"/><circle cx="66" cy="58" r="4.5" fill="#FFABC0"/><path d="M70 28C70 22 78 22 78 28C78 33 70 38 70 38C70 38 62 33 62 28C62 22 70 22 70 28Z" fill="#FF6B7B" ${S}/>`,
  },
  {
    id: 'papa',
    label: '爸爸',
    suggestedWord: 'PAPA',
    suggestedPhrase: 'I love my papa!',
    svgInner: `<circle cx="50" cy="54" r="26" fill="#FFE0C2" ${S}/><path d="M24 48C24 26 36 20 50 20C64 20 76 26 76 48Q64 34 50 36Q36 34 24 48Z" fill="#4B3B34" ${S}/><rect x="33" y="47" width="14" height="10" rx="4" fill="#FFFFFF" ${S}/><rect x="53" y="47" width="14" height="10" rx="4" fill="#FFFFFF" ${S}/><line x1="47" y1="52" x2="53" y2="52" ${S}/><circle cx="40" cy="52" r="2.5" fill="#384C63"/><circle cx="60" cy="52" r="2.5" fill="#384C63"/><path d="M42 65Q50 71 58 65" fill="none" ${S}/>`,
  },
  {
    id: 'baby',
    label: '宝宝',
    suggestedWord: 'BABY',
    suggestedPhrase: 'A sweet happy baby!',
    svgInner: `<circle cx="50" cy="54" r="28" fill="#FFE4CA" ${S}/><path d="M44 26Q50 14 58 24Q52 24 50 28" fill="none" ${S}/><circle cx="40" cy="52" r="3.8" fill="#384C63"/><circle cx="60" cy="52" r="3.8" fill="#384C63"/><circle cx="32" cy="59" r="5" fill="#FFB3C6"/><circle cx="68" cy="59" r="5" fill="#FFB3C6"/><path d="M43 64Q50 70 57 64" fill="none" ${S}/><circle cx="72" cy="30" r="8" fill="#FF85A2" ${S}/>`,
  },
  {
    id: 'heart',
    label: '爱心',
    suggestedWord: 'HEART',
    suggestedPhrase: 'A big red heart!',
    svgInner: `<path d="M50 82C50 82 16 60 16 37C16 24 26 16 37 16C44 16 48 20 50 25C52 20 56 16 63 16C74 16 84 24 84 37C84 60 50 82 50 82Z" fill="#FF667C" ${S}/><path d="M28 36Q28 26 37 25" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>`,
  },
  {
    id: 'milk',
    label: '牛奶',
    suggestedWord: 'MILK',
    suggestedPhrase: 'Yummy fresh milk!',
    svgInner: `<path d="M30 34L40 20H60L70 34V80C70 83 67 86 64 86H36C33 86 30 83 30 80Z" fill="#FFFFFF" ${S}/><rect x="30" y="44" width="40" height="24" fill="#6EC1FF" ${S}/><circle cx="50" cy="56" r="7" fill="#FFFFFF"/>`,
  },
  {
    id: 'banana',
    label: '香蕉',
    suggestedWord: 'BANANA',
    suggestedPhrase: 'A sweet yellow banana!',
    svgInner: `<path d="M74 22C78 46 66 76 24 78C20 78 18 72 22 68C46 62 60 44 64 22Z" fill="#FFE047" ${S}/><rect x="64" y="16" width="10" height="8" rx="3" fill="#8C5936" ${S}/>`,
  },
  {
    id: 'egg',
    label: '鸡蛋',
    suggestedWord: 'EGG',
    suggestedPhrase: 'A nice round egg!',
    svgInner: `<path d="M50 16C68 16 78 44 78 62C78 78 66 86 50 86C34 86 22 78 22 62C22 44 32 16 50 16Z" fill="#FFF4D6" ${S}/><circle cx="42" cy="56" r="3.4" fill="#384C63"/><circle cx="58" cy="56" r="3.4" fill="#384C63"/><path d="M45 64Q50 69 55 64" fill="none" ${S}/>`,
  },
  {
    id: 'bread',
    label: '面包',
    suggestedWord: 'BREAD',
    suggestedPhrase: 'Warm tasty bread!',
    svgInner: `<path d="M22 44C18 30 28 20 50 20C72 20 82 30 78 44V76C78 81 74 84 69 84H31C26 84 22 81 22 76Z" fill="#E6A15C" ${S}/><path d="M29 44C26 34 34 28 50 28C66 28 74 34 71 44V74C71 76 69 78 67 78H33C31 78 29 76 29 74Z" fill="#FFF0C9"/>`,
  },
  {
    id: 'strawberry',
    label: '草莓',
    suggestedWord: 'BERRY',
    suggestedPhrase: 'A sweet red berry!',
    svgInner: `<path d="M50 86C32 82 22 62 24 44C26 32 36 28 50 28C64 28 74 32 76 44C78 62 68 82 50 86Z" fill="#FF5A6E" ${S}/><path d="M32 30L42 20L50 28L58 20L68 30L58 34L50 38L42 34Z" fill="#5CC95C" ${S}/><circle cx="40" cy="48" r="2.6" fill="#FFE680"/><circle cx="58" cy="48" r="2.6" fill="#FFE680"/><circle cx="50" cy="60" r="2.6" fill="#FFE680"/><circle cx="42" cy="70" r="2.6" fill="#FFE680"/><circle cx="58" cy="70" r="2.6" fill="#FFE680"/>`,
  },
  {
    id: 'icecream',
    label: '冰淇淋',
    suggestedWord: 'CONE',
    suggestedPhrase: 'A yummy ice cream cone!',
    svgInner: `<path d="M32 50L50 88L68 50Z" fill="#F2B466" ${S}/><circle cx="50" cy="38" r="20" fill="#FF92B8" ${S}/><circle cx="36" cy="44" r="10" fill="#FF92B8" ${S}/><circle cx="64" cy="44" r="10" fill="#FF92B8" ${S}/><circle cx="50" cy="18" r="6" fill="#FF5266" ${S}/>`,
  },
  {
    id: 'watermelon',
    label: '西瓜',
    suggestedWord: 'MELON',
    suggestedPhrase: 'Sweet juicy watermelon!',
    svgInner: `<path d="M16 42A34 34 0 0 0 84 42Z" fill="#4DC25C" ${S}/><path d="M22 42A28 28 0 0 0 78 42Z" fill="#FF667A" ${S}/><circle cx="38" cy="52" r="2.8" fill="#384C63"/><circle cx="50" cy="58" r="2.8" fill="#384C63"/><circle cx="62" cy="52" r="2.8" fill="#384C63"/>`,
  },
  {
    id: 'book',
    label: '绘本',
    suggestedWord: 'BOOK',
    suggestedPhrase: 'A fun picture book!',
    svgInner: `<rect x="20" y="20" width="60" height="62" rx="10" fill="#59B0FF" ${S}/><rect x="28" y="20" width="8" height="62" fill="#348BE0"/><rect x="44" y="34" width="26" height="16" rx="4" fill="#FFF7D6" ${S}/><path d="M57 38L59 43L64 44L60 47L61 52L57 49L53 52L54 47L50 44L55 43Z" fill="#FFB732"/>`,
  },
  {
    id: 'bed',
    label: '小床',
    suggestedWord: 'BED',
    suggestedPhrase: 'A cozy soft bed!',
    svgInner: `<rect x="14" y="48" width="72" height="24" rx="8" fill="#70BFFF" ${S}/><rect x="14" y="32" width="12" height="48" rx="5" fill="#B57B4C" ${S}/><rect x="74" y="44" width="12" height="36" rx="5" fill="#B57B4C" ${S}/><rect x="26" y="40" width="22" height="12" rx="6" fill="#FFFFFF" ${S}/>`,
  },
  {
    id: 'shoe',
    label: '鞋子',
    suggestedWord: 'SHOE',
    suggestedPhrase: 'A bright blue shoe!',
    svgInner: `<path d="M22 36H44L52 54H78C84 54 86 60 86 68H18V42C18 38 20 36 22 36Z" fill="#59B2FF" ${S}/><rect x="16" y="66" width="72" height="10" rx="5" fill="#FFFFFF" ${S}/><line x1="46" y1="46" x2="54" y2="46" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>`,
  },
  {
    id: 'bus',
    label: '校车',
    suggestedWord: 'BUS',
    suggestedPhrase: 'A big yellow bus!',
    svgInner: `<rect x="14" y="28" width="72" height="42" rx="12" fill="#FFD13B" ${S}/><rect x="22" y="36" width="16" height="14" rx="3" fill="#DDF4FF" ${S}/><rect x="42" y="36" width="16" height="14" rx="3" fill="#DDF4FF" ${S}/><rect x="62" y="36" width="16" height="14" rx="3" fill="#DDF4FF" ${S}/><circle cx="30" cy="72" r="10" fill="#384C63" ${S}/><circle cx="70" cy="72" r="10" fill="#384C63" ${S}/><circle cx="30" cy="72" r="4" fill="#FFFFFF"/><circle cx="70" cy="72" r="4" fill="#FFFFFF"/>`,
  },
  {
    id: 'plane',
    label: '飞机',
    suggestedWord: 'PLANE',
    suggestedPhrase: 'A fast blue plane!',
    svgInner: `<path d="M16 54L46 44L54 20L66 20L60 44L84 44C90 44 90 56 84 56L60 56L66 78L54 78L46 56L22 60L16 54Z" fill="#59B2FF" ${S}/><circle cx="72" cy="50" r="4" fill="#FFFFFF"/>`,
  },
  {
    id: 'boat',
    label: '小船',
    suggestedWord: 'BOAT',
    suggestedPhrase: 'A pretty sailing boat!',
    svgInner: `<line x1="50" y1="18" x2="50" y2="62" ${S}/><path d="M50 20L76 54H50Z" fill="#FF7385" ${S}/><path d="M46 28L26 54H46Z" fill="#FFD452" ${S}/><path d="M16 60H84L74 78H26Z" fill="#59B2FF" ${S}/>`,
  },
  {
    id: 'bike',
    label: '单车',
    suggestedWord: 'BIKE',
    suggestedPhrase: 'A fun red bike!',
    svgInner: `<circle cx="28" cy="66" r="15" fill="none" stroke="#384C63" stroke-width="5"/><circle cx="72" cy="66" r="15" fill="none" stroke="#384C63" stroke-width="5"/><path d="M28 66L46 42H64L72 66M46 42L52 66H28M60 32H70" fill="none" stroke="#FF6B7B" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><line x1="38" y1="36" x2="50" y2="36" stroke="#384C63" stroke-width="5" stroke-linecap="round"/>`,
  },
  {
    id: 'rainbow',
    label: '彩虹',
    suggestedWord: 'RAINBOW',
    suggestedPhrase: 'A bright colorful rainbow!',
    svgInner: `<path d="M18 68A32 32 0 0 1 82 68" fill="none" stroke="#FF6B7B" stroke-width="8" stroke-linecap="round"/><path d="M26 68A24 24 0 0 1 74 68" fill="none" stroke="#FFD13B" stroke-width="8" stroke-linecap="round"/><path d="M34 68A16 16 0 0 1 66 68" fill="none" stroke="#59B2FF" stroke-width="8" stroke-linecap="round"/><circle cx="22" cy="70" r="10" fill="#FFFFFF" ${S}/><circle cx="78" cy="70" r="10" fill="#FFFFFF" ${S}/>`,
  },
  {
    id: 'flower',
    label: '花朵',
    suggestedWord: 'FLOWER',
    suggestedPhrase: 'A pretty pink flower!',
    svgInner: `<line x1="50" y1="54" x2="50" y2="86" stroke="#53BC50" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="26" r="12" fill="#FF92B8" ${S}/><circle cx="68" cy="38" r="12" fill="#FF92B8" ${S}/><circle cx="61" cy="58" r="12" fill="#FF92B8" ${S}/><circle cx="39" cy="58" r="12" fill="#FF92B8" ${S}/><circle cx="32" cy="38" r="12" fill="#FF92B8" ${S}/><circle cx="50" cy="44" r="12" fill="#FFD452" ${S}/>`,
  },
  {
    id: 'music',
    label: '音乐',
    suggestedWord: 'MUSIC',
    suggestedPhrase: 'Happy music notes!',
    svgInner: `<path d="M38 72V28L74 20V64" fill="none" stroke="#8C6FF7" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="30" cy="72" r="11" fill="#FF6B7B" ${S}/><circle cx="66" cy="64" r="11" fill="#FFD13B" ${S}/>`,
  },
  {
    id: 'house',
    label: '房子',
    suggestedWord: 'HOUSE',
    suggestedPhrase: 'A cozy little house!',
    svgInner: `<rect x="22" y="44" width="56" height="38" rx="6" fill="#FFE6A8" ${S}/><path d="M14 48L50 18L86 48Z" fill="#FF7B6B" ${S}/><rect x="42" y="58" width="16" height="24" rx="4" fill="#9E6842" ${S}/><rect x="28" y="54" width="10" height="10" rx="2" fill="#8CD6FF" ${S}/>`,
  },
];

export function customIconDataUrl(iconId: string): string {
  const icon = CUSTOM_STICKER_ICONS.find((i) => i.id === iconId) ?? CUSTOM_STICKER_ICONS[0];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#FFFFFF"/>${icon.svgInner}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
