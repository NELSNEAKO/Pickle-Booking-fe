import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { authApi } from '@/api';

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null);
  const loaded = ref(false);
  let loading = null;

  const isLoggedIn = computed(() => !!user.value);
  const isAdmin = computed(() => user.value?.role === 'ADMIN');

  async function ensureLoaded() {
    if (loaded.value) return;
    loading ??= authApi
      .me()
      .then((r) => (user.value = r.user))
      .catch(() => (user.value = null))
      .finally(() => {
        loaded.value = true;
        loading = null;
      });
    await loading;
  }

  function setUser(u) {
    user.value = u;
    loaded.value = true;
  }

  // Returns 'signed_in' or 'new' (number has no account yet).
  async function signIn(phone, pin) {
    const r = await authApi.signIn(phone, pin);
    if (r.status === 'signed_in') setUser(r.user);
    return r.status;
  }

  async function register(body) {
    const r = await authApi.register(body);
    setUser(r.user);
  }

  async function resetPin(token, pin) {
    const r = await authApi.resetPin(token, pin);
    setUser(r.user);
  }

  async function updateProfile(body) {
    const r = await authApi.updateMe(body);
    user.value = r.user;
  }

  async function logout() {
    await authApi.logout().catch(() => {});
    user.value = null;
  }

  return { user, loaded, isLoggedIn, isAdmin, ensureLoaded, signIn, register, resetPin, updateProfile, logout };
});
