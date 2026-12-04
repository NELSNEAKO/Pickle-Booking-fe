import { defineStore } from 'pinia';
import { ref } from 'vue';
import { publicApi } from '@/api';

// Facility info and public booking rules (name, contact, limits).
export const useInfoStore = defineStore('info', () => {
  const info = ref({
    facilityName: 'Pickleball Courts',
    address: '',
    contactPhone: '',
    messengerUrl: '',
    maxHoursPerBooking: 4,
    bookingWindowDays: 7,
    maxActiveBookings: 2,
  });

  async function load() {
    try {
      info.value = await publicApi.info();
      document.title = `Book a court · ${info.value.facilityName}`;
    } catch {
      /* keep defaults */
    }
  }

  return { info, load };
});
