import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import PublicLayout from '@/layouts/PublicLayout.vue';
import AdminLayout from '@/layouts/AdminLayout.vue';

const routes = [
  {
    path: '/',
    component: PublicLayout,
    children: [
      { path: '', name: 'home', component: () => import('@/views/public/HomeView.vue') },
      { path: 'login', name: 'login', component: () => import('@/views/public/LoginView.vue') },
      { path: 'checkout', name: 'checkout', component: () => import('@/views/public/CheckoutView.vue') },
      { path: 'privacy', name: 'privacy', component: () => import('@/views/public/PrivacyView.vue') },
      { path: 'forgot-pin', name: 'forgot-pin', component: () => import('@/views/public/ForgotPinView.vue') },
      { path: 'reset-pin', name: 'reset-pin', component: () => import('@/views/public/ResetPinView.vue') },
      {
        path: 'account',
        name: 'account',
        component: () => import('@/views/player/AccountView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: 'bookings',
        name: 'my-bookings',
        component: () => import('@/views/player/MyBookingsView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: 'bookings/:ref',
        name: 'booking',
        component: () => import('@/views/player/BookingDetailView.vue'),
        meta: { requiresAuth: true },
      },
    ],
  },
  {
    path: '/admin',
    component: AdminLayout,
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      { path: '', name: 'admin-dashboard', component: () => import('@/views/admin/DashboardView.vue') },
      { path: 'approvals', name: 'admin-approvals', component: () => import('@/views/admin/PendingApprovalsView.vue') },
      { path: 'lookup', name: 'admin-lookup', component: () => import('@/views/admin/LookupView.vue') },
      { path: 'bookings', name: 'admin-bookings', component: () => import('@/views/admin/BookingsView.vue') },
      { path: 'schedule', name: 'admin-schedule', component: () => import('@/views/admin/ScheduleView.vue') },
      { path: 'courts', name: 'admin-courts', component: () => import('@/views/admin/CourtsView.vue') },
      { path: 'hours', name: 'admin-hours', component: () => import('@/views/admin/HoursPricingView.vue') },
      { path: 'blocks', name: 'admin-blocks', component: () => import('@/views/admin/BlocksView.vue') },
      { path: 'players', name: 'admin-players', component: () => import('@/views/admin/PlayersView.vue') },
      { path: 'settings', name: 'admin-settings', component: () => import('@/views/admin/SettingsView.vue') },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  await auth.ensureLoaded();
  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.meta.requiresAdmin && !auth.isAdmin) return { name: 'home' };
  if (to.name === 'login' && auth.isLoggedIn && auth.user?.name) {
    return to.query.redirect || '/';
  }
});
