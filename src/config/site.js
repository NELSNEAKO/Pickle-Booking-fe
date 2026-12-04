// Template settings — change these to brand the app for a venue, then rebuild.
// Facility details (name, address, contact number, Messenger link) are edited in Admin → Settings.
export const site = {
  // Browser title and fallback header name (until Admin → Settings has a facility name).
  appName: 'Court Booking',

  // Booking page heading and the line under it.
  headline: 'Book a court',
  tagline: 'Pick a day, then tap the hours you want. Pay at the venue.',

  // Images in public/. Replace the files (or point to new ones) to use the venue's logo.
  logo: '/logo.svg',
  favicon: '/favicon.svg',

  // primary: buttons, header, selected slots. accent: "Sign in" button and logo background.
  // Lighter and darker shades are generated from primary automatically.
  colors: {
    primary: '#047857',
    accent: '#d9f99d',
  },

  // Example shown in the admin lookup box. Matches the server's reference number format.
  referenceExample: 'PB-7K3Q2',
};

// Applies colors, title and favicon from the config. Called once at startup.
export function applySiteTheme() {
  const root = document.documentElement;
  root.style.setProperty('--brand', site.colors.primary);
  root.style.setProperty('--brand-accent', site.colors.accent);
  document.title = site.appName;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', site.colors.primary);
  document.querySelector('link[rel="icon"]')?.setAttribute('href', site.favicon);
}
