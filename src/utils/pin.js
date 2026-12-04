// Same rules as the server (which has the final say): exactly 6 digits, not an obvious PIN.
const WEAK = new Set([
  '123456', '654321', '123123', '121212', '112233', '123321', '012345', '098765', '987654', '234567',
  '345678', '456789', '567890', '696969', '159753', '147258', '111222', '101010', '202020', '131313',
]);

export function pinProblem(pin) {
  if (!/^\d{6}$/.test(pin)) return 'Your PIN must be exactly 6 digits.';
  if (WEAK.has(pin) || /^(\d)\1{5}$/.test(pin)) return 'That PIN is too easy to guess. Please choose another.';
  return null;
}

export function phoneLooksValid(phone) {
  return /^(09\d{9}|9\d{9}|639\d{9})$/.test(String(phone).replace(/\D/g, ''));
}
