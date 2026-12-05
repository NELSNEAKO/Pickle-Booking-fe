import { defineStore } from 'pinia';
import { ref } from 'vue';
import { publicApi } from '@/api';
import { site } from '@/config/site';

// Facility info and public booking rules (name, contact, limits).
export const useInfoStore = defineStore('info', () => {
  const info = ref({
    facilityName: site.appName,
    address: '',
    contactPhone: '',
    messengerUrl: '',
    maxHoursPerBooking: 4,
    bookingWindowDays: 7,
    maxActiveBookings: 2,
  });

  // Returns true when the server answered (used by the splash loader).
  async function load() {
    try {
      const loaded = await publicApi.info();
      info.value = { ...loaded, facilityName: loaded.facilityName || site.appName };
      document.title = `${site.headline} · ${info.value.facilityName}`;
      return true;
    } catch {
      return false; // keep defaults
    }
  }

  return { info, load };
});
