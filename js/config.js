/**
 * Hangul Arcade — Global Configuration & Monetization Slots
 * Edit the URLs/IDs below anytime to connect AdSense, affiliates, or donations.
 */
export const SITE_CONFIG = {
  brandName: 'Hangul Arcade',
  koreanName: '한글 아케이드',
  siteUrl: 'https://icarus772k-lab.github.io/hangul-arcade/',
  tagline: 'Learn to read Korean Hangul through 3 fast, addictive web games.',
  // Set `enabled: true` and paste your live links/IDs when ready to monetize:
  monetization: {
    showResourceCard: true,
    affiliateTutor: {
      label: 'Practice with a Native Korean Tutor',
      sublabel: '1-on-1 live Korean lessons (Affiliate Partner Slot)',
      url: 'https://www.italki.com/en/teachers/korean',
      badge: 'NEXT STEP',
    },
    cheatSheetProduct: {
      label: 'Printable Hangul Cheat Sheet PDF',
      sublabel: 'All 40 letters + 100 travel words on 1 page',
      url: 'https://buymeacoffee.com/',
      badge: 'GUIDE',
    },
    supportUrl: 'https://buymeacoffee.com/',
    // Optional Google AdSense client ID (e.g. 'ca-pub-XXXXXXXXXXXXXXXX')
    adsenseClientId: '',
  },
};
