import { defineStore } from 'pinia';
import { ref } from 'vue';
import { adminApi } from '@/api';

// Pending-approval count for the badge in the admin nav.
export const useAdminStore = defineStore('admin', () => {
  const pendingCount = ref(0);
  let timer = null;

  async function refreshPending() {
    try {
      pendingCount.value = (await adminApi.pending()).bookings.length;
    } catch {
      /* ignore */
    }
  }

  function startPolling() {
    refreshPending();
    clearInterval(timer);
    timer = setInterval(refreshPending, 60000);
  }

  function stopPolling() {
    clearInterval(timer);
  }

  return { pendingCount, refreshPending, startPolling, stopPolling };
});
