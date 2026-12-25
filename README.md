# 🇰🇷 Hangul Arcade (한글 아케이드)

**Learn to read Korean Hangul through 3 fast, addictive web mini-games + live Global Rankings — instant native audio, Google Sign-In, cloud-synced Wordbook & daily streaks.**

🌐 **Live App (Google Cloud Run):** `https://hangul-arcade-640011192792.asia-east1.run.app`
📦 **GitHub Pages (Optional Static Mirror):** `https://icarus772k-lab.github.io/hangul-arcade/`

---

## 🎮 3 Mini-Games in One Arcade

1. **⚡ Speed Read (60-Second Rush)**
   - **Lv.1 Loanwords** (`커피`, `피자`, `버스`, `호텔`) for instant confidence in 60 seconds
   - **Lv.2 Café & Travel Menus** (`김치`, `떡볶이`, `포장`, `화장실`, `지하철`)
   - **Lv.3 K-Pop & K-Drama Essentials** (`사랑`, `대박`, `진짜`, `화이팅`)
   - Combo bonus time (+3s every 5-streak), pronunciation toggle, and shareable challenge scores
2. **🧩 Syllable Craft (Jamo Block Builder)**
   - Snap Korean consonants & vowels together and watch Unicode Hangul blocks (`ㄱ + ㅣ + ㅁ → 김`) assemble live
   - Progressive difficulty from single CV blocks → CVC final consonants → real 2-syllable words
   - Normal & slow (`0.68x`) Korean audio + interactive Hint button
3. **📅 Daily K-Word (Global 5-Jamo Hangul Puzzle)**
   - One deterministic daily Korean word worldwide, solved letter-by-letter (`🟩🟨⬜`)
   - Live Hangul syllable preview, full on-screen Hangul keyboard with romanization labels + Tense (`ㄲ ㄸ ㅃ ㅆ ㅉ`) toggle + desktop 2-bulsik typing
   - 1-click emoji grid sharing + unlimited Bonus Practice mode

Plus: **📖 Interactive 1-Minute Hangul Cheat Sheet** (tap any letter to hear audio + visual mnemonics), **📚 Personal Collected Wordbook**, **🔥 Daily Streak**, and **🏆 XP Ranks** (`Hangul Rookie` → `Sejong Master`).

---

## 🚀 GitHub Pages 배포 방법 (1분 세팅)

이 저장소에는 이미 `.github/workflows/pages.yml` 자동 배포 워크플로우가 포함되어 있습니다.

1. GitHub 저장소의 **Settings → Pages**로 이동
2. **Build and deployment → Source**를 **`GitHub Actions`**로 선택
3. `main` 브랜치에 push되면 자동으로 `https://icarus772k-lab.github.io/hangul-arcade/`에 배포됩니다.

---

## 💰 수익화 연동 가이드 (`js/config.js`)

[`js/config.js`](js/config.js) 파일 하나만 수정하면 수익화 링크를 바로 붙일 수 있습니다:

- **해외 한국어 튜터 제휴 (고단가 추천)**: `affiliateTutor.url`에 **italki / Preply** 제휴 링크 입력
- **디지털 상품 판매**: `cheatSheetProduct.url`에 Gumroad / Buy Me a Coffee 한글 치트시트 PDF(\$3~\$5) 링크 입력
- **Google AdSense**: `index.html`의 `<head>`에 AdSense 스크립트 추가 후 트래픽 유입 시 자동 광고 활성화

---

## 🌍 글로벌 무료 홍보 체크리스트

- **웹게임 포털 (Itch.io)**: 이 저장소를 `.zip`으로 압축해 HTML5 게임으로 무료 업로드 (`korean`, `hangul`, `educational`, `puzzle` 태그)
- **Reddit**: `r/Korean`, `r/languagelearning`, `r/WebGames`에 *"I built a free 3-in-1 web arcade to practice reading Hangul fast (loanwords, syllable builder, daily puzzle)"* 형태로 피드백 요청 글 공유
- **숏폼 (TikTok / YouTube Shorts / Reels / 영문 Threads)**: Speed Read 15초 플레이 화면 녹화 + *"Can you read this Korean café menu before the timer hits 0?"*
- **Google Search Console**: 사이트 배포 후 `sitemap.xml` 등록 → `learn hangul game`, `read korean practice` 영문 검색 유입 확보

---

## 🛠️ Local Development

Pure HTML, CSS, and ES Modules — no build step required:

```bash
python3 -m http.server 8080
# Open http://localhost:8080
```
