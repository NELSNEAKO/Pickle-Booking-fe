// The grid saves the chosen slot here; the checkout page reads it.
const KEY = 'pb_checkout';

export function saveCheckout(selection) {
  sessionStorage.setItem(KEY, JSON.stringify(selection));
}

export function readCheckout() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
}

export function clearCheckout() {
  sessionStorage.removeItem(KEY);
}
