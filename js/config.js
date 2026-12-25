/**
 * Hangul Arcade — Global Configuration & Monetization Slots
 * Edit the URLs/IDs below anytime to connect AdSense, affiliates, or donations.
 */
export const SITE_CONFIG = {
  brandName: 'Hangul Arcade',
  koreanName: '한글 아케이드',
  siteUrl: 'https://hangul-arcade.cloud.run',
  tagline: 'Learn to read Korean Hangul through 5 fast, addictive web games.',
  // Set `enabled: true` and paste your live links/IDs when ready to monetize:
  monetization: {
    showResourceCard: true,
    affiliateTutor: {
      label: 'Practice with a Native Korean Tutor',
      sublabel: '1-on-1 live Korean lessons on italki · Get $10 bonus credit',
      url: 'https://www.italki.com/affshare?ref=af34869888',
      badge: 'NEXT STEP',
    },
    cheatSheetProduct: {
      label: 'Printable Hangul Cheat Sheet PDF (v2.0)',
      sublabel: '3-page PDF: 36 letters, 60 Seoul words, Kiosk & Sound Battle guide',
      url: 'https://buymeacoffee.com/icarus772k/e/614842',
      badge: 'GUIDE',
    },
    supportUrl: 'https://buymeacoffee.com/icarus772k',
    // Optional Google AdSense client ID (e.g. 'ca-pub-XXXXXXXXXXXXXXXX')
    adsenseClientId: '',
  },
};
