// Template settings — change these to brand the app for a venue, then rebuild. See BRAND.md.
// Facility details (name, address, contact number, Messenger link) are edited in Admin → Settings.
export const site = {
  // Browser title and fallback header name (until Admin → Settings has a facility name).
  appName: 'Court Booking',

  // Booking page heading and the line under it.
  headline: 'Book your court',
  tagline: 'Tap your hours. Pay by QR. Play.',

  // Images in public/. Replace the files (or point to new ones) to use the venue's logo.
  logo: '/logo.svg',
  favicon: '/favicon.svg',

  // "Court day" palette. Each color has one job (BRAND.md):
  //   primary — court green: header, main buttons, finished steps (shades are generated from it)
  //   accent  — ball yellow: ONLY the player's own picks (selected hours, Reserve, timer). Keep it rare.
  //   ink     — text, the Reserve bar, booked cells, the active date
  //   chalk   — page background
  colors: {
    primary: '#0e5a43',
    accent: '#d8f24a',
    ink: '#14211c',
    chalk: '#f5f3ec',
  },

  // Example shown in the admin lookup box. Matches the server's reference number format.
  referenceExample: 'PB-7K3Q2',
};

// Applies colors, title and favicon from the config. Called once at startup.
export function applySiteTheme() {
  const root = document.documentElement;
  root.style.setProperty('--brand', site.colors.primary);
  root.style.setProperty('--brand-accent', site.colors.accent);
  root.style.setProperty('--ink', site.colors.ink);
  root.style.setProperty('--chalk', site.colors.chalk);
  document.title = site.appName;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', site.colors.primary);
  document.querySelector('link[rel="icon"]')?.setAttribute('href', site.favicon);
}
