import { http } from './http';

const data = (p) => p.then((r) => r.data);

export const authApi = {
  // Phone + PIN: { status: 'signed_in', user } or { status: 'new' } for numbers without an account.
  signIn: (phone, pin) => data(http.post('/auth/pin', { phone, pin })),
  register: (body) => data(http.post('/auth/register', body)),
  forgotPin: (phone) => data(http.post('/auth/pin/forgot', { phone })),
  resetPin: (token, pin) => data(http.post('/auth/pin/reset', { token, pin })),
  changePin: (currentPin, newPin) => data(http.post('/auth/pin/change', { currentPin, newPin })),
  me: () => data(http.get('/auth/me')),
  updateMe: (body) => data(http.patch('/auth/me', body)),
  logout: () => data(http.post('/auth/logout')),
};

export const publicApi = {
  info: () => data(http.get('/public/info')),
  availability: (date) => data(http.get('/availability', { params: { date } })),
  paymentMethods: () => data(http.get('/public/payment-methods')),
};

export const bookingApi = {
  create: (payload) => data(http.post('/bookings', payload)),
  mine: () => data(http.get('/bookings/me')),
  get: (referenceNo) => data(http.get(`/bookings/${encodeURIComponent(referenceNo)}`)),
  submitPayment: (referenceNo, body) =>
    data(http.post(`/bookings/${encodeURIComponent(referenceNo)}/payment`, body, { timeout: 60000 })),
};

export const adminApi = {
  dashboard: (date) => data(http.get('/admin/dashboard', { params: { date } })),
  bookings: (params) => data(http.get('/admin/bookings', { params })),
  pending: () => data(http.get('/admin/bookings/pending')),
  lookup: (ref) => data(http.get('/admin/bookings/lookup', { params: { ref } })),
  approve: (id) => data(http.post(`/admin/bookings/${id}/approve`)),
  approveBulk: (ids) => data(http.post('/admin/bookings/approve-bulk', { ids })),
  reject: (id, reason) => data(http.post(`/admin/bookings/${id}/reject`, { reason })),
  cancel: (id, reason) => data(http.post(`/admin/bookings/${id}/cancel`, { reason })),
  markPaid: (id, method) => data(http.post(`/admin/bookings/${id}/paid`, { method })),
  checkIn: (id) => data(http.post(`/admin/bookings/${id}/check-in`)),
  noShow: (id) => data(http.post(`/admin/bookings/${id}/no-show`)),
  schedule: (date) => data(http.get('/admin/schedule', { params: { date } })),

  courts: () => data(http.get('/admin/courts')),
  createCourt: (body) => data(http.post('/admin/courts', body)),
  updateCourt: (id, body) => data(http.patch(`/admin/courts/${id}`, body)),

  hours: () => data(http.get('/admin/hours')),
  saveHours: (hours) => data(http.put('/admin/hours', { hours })),
  pricingRules: () => data(http.get('/admin/pricing-rules')),
  createRule: (body) => data(http.post('/admin/pricing-rules', body)),
  updateRule: (id, body) => data(http.put(`/admin/pricing-rules/${id}`, body)),
  deleteRule: (id) => data(http.delete(`/admin/pricing-rules/${id}`)),

  blocks: () => data(http.get('/admin/blocks')),
  createBlock: (body) => data(http.post('/admin/blocks', body)),
  deleteBlock: (id) => data(http.delete(`/admin/blocks/${id}`)),

  players: (params) => data(http.get('/admin/players', { params })),
  player: (id) => data(http.get(`/admin/players/${id}`)),
  addPlayer: (body) => data(http.post('/admin/players', body)),
  blockPlayer: (id) => data(http.post(`/admin/players/${id}/block`)),
  unblockPlayer: (id) => data(http.post(`/admin/players/${id}/unblock`)),
  setRole: (id, role) => data(http.post(`/admin/players/${id}/role`, { role })),
  tempPin: (id) => data(http.post(`/admin/players/${id}/temp-pin`)),

  paymentMethods: () => data(http.get('/admin/payment-methods')),
  createPaymentMethod: (body) => data(http.post('/admin/payment-methods', body, { timeout: 60000 })),
  updatePaymentMethod: (id, body) => data(http.patch(`/admin/payment-methods/${id}`, body, { timeout: 60000 })),
  deletePaymentMethod: (id) => data(http.delete(`/admin/payment-methods/${id}`)),

  settings: () => data(http.get('/admin/settings')),
  saveSettings: (body) => data(http.put('/admin/settings', body)),
};
