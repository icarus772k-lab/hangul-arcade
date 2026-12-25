/**
 * Hangul Arcade v2.0 — New Game Mode Datasets:
 * 1. Seoul Café & Diner Kiosk Ordering Missions (8 authentic Korean kiosk tasks)
 * 2. Sound Battle Minimal-Pair Listening Contrasts (16 rounds of plain/aspirated/tense Hangul)
 */

export const KIOSK_MISSIONS = [
  {
    id: 'cafe-1',
    venue: 'SEOUL CAFÉ KIOSK',
    orderNo: '#104',
    mission: {
      en: 'Order an Iced Americano for Takeout (To-Go).',
      ja: 'アイスアメリカーノを「テイクアウト（持ち帰り）」で注文しよう！',
      es: 'Pide un Americano Helado para llevar (Takeout).',
    },
    hint: {
      en: '아이스 아메리카노 = Iced Americano · 포장 = Takeout',
      ja: '아이스 아메리카노 = アイスアメリカーノ · 포장 = 持ち帰り',
      es: '아이스 아메리카노 = Americano Helado · 포장 = Para llevar',
    },
    steps: [
      {
        label: '1. 메뉴 선택 (Choose Drink)',
        key: 'item',
        target: '아이스 아메리카노',
        options: [
          { ko: '아이스 아메리카노', price: '₩4,500', rom: 'a-i-seu a-me-ri-ka-no' },
          { ko: '따뜻한 녹차', price: '₩4,800', rom: 'tta-tteut-han nok-cha' },
          { ko: '딸기 스무디', price: '₩5,800', rom: 'ttal-gi seu-mu-di' },
          { ko: '망고 빙수', price: '₩12,000', rom: 'mang-go bing-su' },
        ],
      },
      {
        label: '2. 식사 장소 (Where to enjoy?)',
        key: 'place',
        target: '포장',
        options: [
          { ko: '매장', price: 'Dine-in', rom: 'mae-jang' },
          { ko: '포장', price: 'To-Go', rom: 'po-jang' },
        ],
      },
    ],
  },
  {
    id: 'cafe-2',
    venue: 'SEOUL CAFÉ KIOSK',
    orderNo: '#105',
    mission: {
      en: 'Order Hot Green Tea to drink Inside the Café (Dine-in).',
      ja: '温かい緑茶を「店内（イートイン）」で注文しよう！',
      es: 'Pide Té Verde Caliente para tomar en el local (Dine-in).',
    },
    hint: {
      en: '녹차 = Green Tea · 따뜻하게 = Hot · 매장 = Dine-in',
      ja: '녹차 = 緑茶 · 따뜻하게 = ホット · 매장 = 店内',
      es: '녹차 = Té Verde · 따뜻하게 = Caliente · 매장 = En el local',
    },
    steps: [
      {
        label: '1. 메뉴 선택 (Choose Drink)',
        key: 'item',
        target: '녹차',
        options: [
          { ko: '카페 라떼', price: '₩5,000', rom: 'ka-pe rat-te' },
          { ko: '녹차', price: '₩4,500', rom: 'nok-cha' },
          { ko: '오렌지 주스', price: '₩5,500', rom: 'o-ren-ji ju-seu' },
          { ko: '초코 케이크', price: '₩6,200', rom: 'cho-ko ke-i-keu' },
        ],
      },
      {
        label: '2. 온도 선택 (Temperature)',
        key: 'temp',
        target: '따뜻하게',
        options: [
          { ko: '따뜻하게', price: 'HOT', rom: 'tta-tteut-ha-ge' },
          { ko: '차갑게', price: 'ICED', rom: 'cha-gap-ge' },
        ],
      },
      {
        label: '3. 식사 장소 (Dine-in or Takeout)',
        key: 'place',
        target: '매장',
        options: [
          { ko: '매장', price: 'Inside', rom: 'mae-jang' },
          { ko: '포장', price: 'To-Go', rom: 'po-jang' },
        ],
      },
    ],
  },
  {
    id: 'diner-1',
    venue: 'MYEONGDONG BUNSIK KIOSK',
    orderNo: '#208',
    mission: {
      en: 'Order Tteokbokki (Spicy Rice Cakes) — Mild Flavor — for Dine-in.',
      ja: 'トッポッキを「マイルド（辛くない味）」「店内」で注文しよう！',
      es: 'Pide Tteokbokki — Sabor Suave (Mild) — para comer en el local.',
    },
    hint: {
      en: '떡볶이 = Tteokbokki · 순한맛 = Mild · 매장 = Dine-in',
      ja: '떡볶이 = トッポッキ · 순한맛 = マイルド味 · 매장 = 店内',
      es: '떡볶이 = Tteokbokki · 순한맛 = Suave · 매장 = En el local',
    },
    steps: [
      {
        label: '1. 음식 선택 (Choose Dish)',
        key: 'item',
        target: '떡볶이',
        options: [
          { ko: '김밥', price: '₩4,500', rom: 'gim-bap' },
          { ko: '라면', price: '₩5,000', rom: 'ra-myeon' },
          { ko: '떡볶이', price: '₩5,500', rom: 'tteok-bok-ki' },
          { ko: '만두', price: '₩5,000', rom: 'man-du' },
        ],
      },
      {
        label: '2. 맵기 선택 (Spice Level)',
        key: 'spice',
        target: '순한맛',
        options: [
          { ko: '순한맛', price: 'Mild', rom: 'sun-han-mat' },
          { ko: '매운맛', price: 'Spicy 🔥', rom: 'mae-un-mat' },
        ],
      },
      {
        label: '3. 식사 장소 (Dine-in or Takeout)',
        key: 'place',
        target: '매장',
        options: [
          { ko: '매장', price: 'Inside', rom: 'mae-jang' },
          { ko: '포장', price: 'To-Go', rom: 'po-jang' },
        ],
      },
    ],
  },
  {
    id: 'diner-2',
    venue: 'HONGDAE FOOD COURT KIOSK',
    orderNo: '#312',
    mission: {
      en: 'Order Bibimbap + Card Payment + Print Receipt.',
      ja: 'ビビンバを選び、「カード決済」「レシート印刷」で注文しよう！',
      es: 'Pide Bibimbap + Pago con Tarjeta + Imprimir Recibo.',
    },
    hint: {
      en: '비빔밥 = Bibimbap · 카드 결제 = Card · 영수증 출력 = Print Receipt',
      ja: '비빔밥 = ビビンバ · 카드 결제 = カード決済 · 영수증 출력 = レシート印刷',
      es: '비빔밥 = Bibimbap · 카드 결제 = Tarjeta · 영수증 출력 = Imprimir recibo',
    },
    steps: [
      {
        label: '1. 음식 선택 (Choose Dish)',
        key: 'item',
        target: '비빔밥',
        options: [
          { ko: '불고기', price: '₩11,000', rom: 'bul-go-gi' },
          { ko: '비빔밥', price: '₩9,500', rom: 'bi-bim-bap' },
          { ko: '김치찌개', price: '₩9,000', rom: 'gim-chi-jji-gae' },
          { ko: '삼겹살', price: '₩15,000', rom: 'sam-gyeop-sal' },
        ],
      },
      {
        label: '2. 결제 수단 (Payment)',
        key: 'pay',
        target: '카드 결제',
        options: [
          { ko: '카드 결제', price: 'Card', rom: 'ka-deu gyeol-je' },
          { ko: '현금 결제', price: 'Cash', rom: 'hyeon-geum gyeol-je' },
        ],
      },
      {
        label: '3. 영수증 (Receipt)',
        key: 'receipt',
        target: '영수증 출력',
        options: [
          { ko: '영수증 출력', price: 'Yes', rom: 'yeong-su-jeung chul-lyeok' },
          { ko: '영수증 미출력', price: 'No', rom: 'yeong-su-jeung mi-chul-lyeok' },
        ],
      },
    ],
  },
  {
    id: 'dessert-1',
    venue: 'GANGNAM DESSERT CAFÉ',
    orderNo: '#419',
    mission: {
      en: 'Order Shaved Ice (Bingsu) + Takeout + No Receipt.',
      ja: 'ピンス（かき氷）を「テイクアウト」「レシート不要」で注文しよう！',
      es: 'Pide Bingsu (Hielo Raspado) + Para llevar + Sin recibo.',
    },
    hint: {
      en: '빙수 = Shaved Ice · 포장 = Takeout · 영수증 미출력 = No Receipt',
      ja: '빙수 = ピンス · 포장 = 持ち帰り · 영수증 미출력 = レシート不要',
      es: '빙수 = Bingsu · 포장 = Para llevar · 영수증 미출력 = Sin recibo',
    },
    steps: [
      {
        label: '1. 디저트 선택 (Choose Dessert)',
        key: 'item',
        target: '빙수',
        options: [
          { ko: '치즈 케이크', price: '₩6,800', rom: 'chi-jeu ke-i-keu' },
          { ko: '빙수', price: '₩12,500', rom: 'bing-su' },
          { ko: '아이스크림', price: '₩4,500', rom: 'a-i-seu-keu-rim' },
          { ko: '바나나 빵', price: '₩4,200', rom: 'ba-na-na ppang' },
        ],
      },
      {
        label: '2. 식사 장소 (Dine-in or Takeout)',
        key: 'place',
        target: '포장',
        options: [
          { ko: '매장', price: 'Inside', rom: 'mae-jang' },
          { ko: '포장', price: 'To-Go', rom: 'po-jang' },
        ],
      },
      {
        label: '3. 영수증 (Receipt)',
        key: 'receipt',
        target: '영수증 미출력',
        options: [
          { ko: '영수증 출력', price: 'Print', rom: 'yeong-su-jeung chul-lyeok' },
          { ko: '영수증 미출력', price: 'No Receipt', rom: 'yeong-su-jeung mi-chul-lyeok' },
        ],
      },
    ],
  },
  {
    id: 'chicken-1',
    venue: 'SEOUL CHIMAEK KIOSK',
    orderNo: '#521',
    mission: {
      en: 'Order Fried Chicken — Spicy Flavor — for Takeout.',
      ja: 'フライドチキンを「辛い味（매운맛）」「テイクアウト」で注文しよう！',
      es: 'Pide Pollo Frito — Sabor Picante — para llevar (Takeout).',
    },
    hint: {
      en: '치킨 = Fried Chicken · 매운맛 = Spicy · 포장 = Takeout',
      ja: '치킨 = チキン · 매운맛 = 辛い味 · 포장 = 持ち帰り',
      es: '치킨 = Pollo Frito · 매운맛 = Picante · 포장 = Para llevar',
    },
    steps: [
      {
        label: '1. 메뉴 선택 (Choose Main)',
        key: 'item',
        target: '치킨',
        options: [
          { ko: '치킨', price: '₩19,000', rom: 'chi-kin' },
          { ko: '피자', price: '₩21,000', rom: 'pi-ja' },
          { ko: '햄버거', price: '₩8,500', rom: 'haem-beo-geo' },
          { ko: '만두', price: '₩6,000', rom: 'man-du' },
        ],
      },
      {
        label: '2. 맛 선택 (Flavor)',
        key: 'spice',
        target: '매운맛',
        options: [
          { ko: '순한맛', price: 'Mild', rom: 'sun-han-mat' },
          { ko: '매운맛', price: 'Spicy 🔥', rom: 'mae-un-mat' },
        ],
      },
      {
        label: '3. 식사 장소 (Where?)',
        key: 'place',
        target: '포장',
        options: [
          { ko: '매장', price: 'Inside', rom: 'mae-jang' },
          { ko: '포장', price: 'To-Go', rom: 'po-jang' },
        ],
      },
    ],
  },
];

/**
 * Sound Battle — 16 Minimal-Pair / Trio Listening Challenges
 * Focuses on the #1 hardest skill for Korean learners: plain vs aspirated vs tense consonants!
 */
export const SOUND_ROUNDS = [
  {
    target: { ko: '불', rom: 'bul', en: 'Fire' },
    options: [
      { ko: '불', rom: 'bul', en: 'Fire' },
      { ko: '풀', rom: 'pul', en: 'Grass' },
      { ko: '뿔', rom: 'ppul', en: 'Horn' },
    ],
    tip: 'ㅂ (soft b/p) vs ㅍ (strong puff of air) vs ㅃ (sharp, tense, no air)',
  },
  {
    target: { ko: '뿔', rom: 'ppul', en: 'Horn' },
    options: [
      { ko: '불', rom: 'bul', en: 'Fire' },
      { ko: '풀', rom: 'pul', en: 'Grass' },
      { ko: '뿔', rom: 'ppul', en: 'Horn' },
    ],
    tip: 'ㅃ is sharp and high-pitched with zero puff of air!',
  },
  {
    target: { ko: '달', rom: 'dal', en: 'Moon' },
    options: [
      { ko: '달', rom: 'dal', en: 'Moon' },
      { ko: '탈', rom: 'tal', en: 'Mask' },
      { ko: '딸', rom: 'ttal', en: 'Daughter' },
    ],
    tip: 'ㄷ (soft d/t) vs ㅌ (aspirated t) vs ㄸ (tense tt)',
  },
  {
    target: { ko: '딸', rom: 'ttal', en: 'Daughter' },
    options: [
      { ko: '달', rom: 'dal', en: 'Moon' },
      { ko: '탈', rom: 'tal', en: 'Mask' },
      { ko: '딸', rom: 'ttal', en: 'Daughter' },
    ],
    tip: 'Notice the crisp, tense onset of ㄸ (ttal)!',
  },
  {
    target: { ko: '빵', rom: 'ppang', en: 'Bread' },
    options: [
      { ko: '방', rom: 'bang', en: 'Room' },
      { ko: '팡', rom: 'pang', en: 'Pop!' },
      { ko: '빵', rom: 'ppang', en: 'Bread' },
    ],
    tip: '방 (Room) vs 빵 (Bread) — a classic Seoul café contrast!',
  },
  {
    target: { ko: '자다', rom: 'ja-da', en: 'To sleep' },
    options: [
      { ko: '자다', rom: 'ja-da', en: 'To sleep' },
      { ko: '차다', rom: 'cha-da', en: 'To kick / Cold' },
      { ko: '짜다', rom: 'jja-da', en: 'Salty' },
    ],
    tip: 'ㅈ (soft j) vs ㅊ (ch with air) vs ㅉ (tense jj)',
  },
  {
    target: { ko: '짜다', rom: 'jja-da', en: 'Salty' },
    options: [
      { ko: '자다', rom: 'ja-da', en: 'To sleep' },
      { ko: '차다', rom: 'cha-da', en: 'To kick / Cold' },
      { ko: '짜다', rom: 'jja-da', en: 'Salty' },
    ],
    tip: 'Useful at Korean restaurants: 짜다 = salty!',
  },
  {
    target: { ko: '쌀', rom: 'ssal', en: 'Uncooked Rice' },
    options: [
      { ko: '살', rom: 'sal', en: 'Flesh / Age' },
      { ko: '쌀', rom: 'ssal', en: 'Uncooked Rice' },
      { ko: '잘', rom: 'jal', en: 'Well' },
    ],
    tip: 'ㅅ is airy and soft; ㅆ is a tight, sharp hiss!',
  },
  {
    target: { ko: '커피', rom: 'keo-pi', en: 'Coffee' },
    options: [
      { ko: '커피', rom: 'keo-pi', en: 'Coffee' },
      { ko: '코피', rom: 'ko-pi', en: 'Nosebleed!' },
      { ko: '카피', rom: 'ka-pi', en: 'Copy' },
    ],
    tip: 'Careful! ㅓ (eo) = Coffee, ㅗ (o) = Nosebleed! 😂',
  },
  {
    target: { ko: '사랑', rom: 'sa-rang', en: 'Love' },
    options: [
      { ko: '사랑', rom: 'sa-rang', en: 'Love' },
      { ko: '사람', rom: 'sa-ram', en: 'Person' },
      { ko: '바람', rom: 'ba-ram', en: 'Wind' },
    ],
    tip: 'Listen to the final batchim: ㅇ (-ng) vs ㅁ (-m)!',
  },
  {
    target: { ko: '공', rom: 'gong', en: 'Ball' },
    options: [
      { ko: '공', rom: 'gong', en: 'Ball' },
      { ko: '콩', rom: 'kong', en: 'Bean' },
      { ko: '꽁', rom: 'kkong', en: 'Frozen tight' },
    ],
    tip: 'ㄱ (soft g/k) vs ㅋ (strong k with air) vs ㄲ (tense kk)',
  },
  {
    target: { ko: '콩', rom: 'kong', en: 'Bean' },
    options: [
      { ko: '공', rom: 'gong', en: 'Ball' },
      { ko: '콩', rom: 'kong', en: 'Bean' },
      { ko: '꽁', rom: 'kkong', en: 'Frozen tight' },
    ],
    tip: 'ㅋ has a strong puff of breath right at the start.',
  },
  {
    target: { ko: '오빠', rom: 'o-ppa', en: 'Older Brother' },
    options: [
      { ko: '오빠', rom: 'o-ppa', en: 'Older Brother' },
      { ko: '아빠', rom: 'a-ppa', en: 'Dad' },
      { ko: '어빠', rom: 'eo-ppa', en: '(Not a word)' },
    ],
    tip: 'Listen to the opening vowel: ㅗ (oh) vs ㅏ (ah)!',
  },
  {
    target: { ko: '배', rom: 'bae', en: 'Pear / Boat / Belly' },
    options: [
      { ko: '배', rom: 'bae', en: 'Pear / Boat' },
      { ko: '패', rom: 'pae', en: 'Card / Tag' },
      { ko: '빼', rom: 'ppae', en: 'Subtract / Remove' },
    ],
    tip: 'ㅂ (soft) vs ㅍ (aspirated) vs ㅃ (tense)',
  },
  {
    target: { ko: '비', rom: 'bi', en: 'Rain' },
    options: [
      { ko: '비', rom: 'bi', en: 'Rain' },
      { ko: '피', rom: 'pi', en: 'Blood' },
      { ko: '삐', rom: 'ppi', en: 'Beep!' },
    ],
    tip: 'Classic contrast: 비 (Rain) vs 피 (Blood)!',
  },
  {
    target: { ko: '바다', rom: 'ba-da', en: 'Ocean' },
    options: [
      { ko: '바다', rom: 'ba-da', en: 'Ocean' },
      { ko: '파다', rom: 'pa-da', en: 'To dig' },
      { ko: '바람', rom: 'ba-ram', en: 'Wind' },
    ],
    tip: 'Listen for soft ㅂ (ba-da) vs airy ㅍ (pa-da).',
  },
];
