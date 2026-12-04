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

  async function verifyOtp(phone, code, consent) {
    const r = await authApi.verifyOtp(phone, code, consent);
    user.value = r.user;
    loaded.value = true;
    return r;
  }

  async function updateName(name) {
    const r = await authApi.updateMe(name);
    user.value = r.user;
  }

  async function logout() {
    await authApi.logout().catch(() => {});
    user.value = null;
  }

  return { user, loaded, isLoggedIn, isAdmin, ensureLoaded, verifyOtp, updateName, logout };
});
