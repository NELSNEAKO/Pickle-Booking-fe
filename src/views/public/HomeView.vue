<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { bookingApi, publicApi } from '@/api';
import { errorCode, errorMessage } from '@/api/http';
import AppModal from '@/components/AppModal.vue';
import DateStrip from '@/components/booking/DateStrip.vue';
import SlotGrid from '@/components/booking/SlotGrid.vue';
import { useAuthStore } from '@/stores/auth';
import { useInfoStore } from '@/stores/info';
import { addDays, hourRangeLabel, longDate, manilaToday, peso } from '@/utils/format';

const PENDING_KEY = 'pb_pending_reservation';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const infoStore = useInfoStore();

const date = ref(manilaToday());
const grid = ref(null);
const loading = ref(false);
const loadError = ref('');
const selection = ref(null);
const notice = ref('');
const confirmOpen = ref(false);
const submitting = ref(false);
const submitError = ref('');

const maxHours = computed(() => grid.value?.maxHoursPerBooking ?? infoStore.info.maxHoursPerBooking);
const selectedCourt = computed(() => grid.value?.courts.find((c) => c.id === selection.value?.courtId));
const selectedSlots = computed(() => {
  const s = selection.value;
  if (!s || !selectedCourt.value) return [];
  return selectedCourt.value.slots.filter((x) => x.hour >= s.startHour && x.hour < s.startHour + s.hours);
});
const total = computed(() => selectedSlots.value.reduce((sum, s) => sum + s.priceCentavos, 0));

async function load({ keepSelection = false } = {}) {
  loading.value = true;
  loadError.value = '';
  try {
    grid.value = await publicApi.availability(date.value);
    if (!keepSelection) selection.value = null;
  } catch (err) {
    loadError.value = errorMessage(err);
  } finally {
    loading.value = false;
  }
}

let resuming = false;
watch(date, () => {
  if (resuming) return;
  notice.value = '';
  load();
});

function isAvailable(court, hour) {
  return court.slots.find((s) => s.hour === hour)?.status === 'available';
}

function onTap(court, slot) {
  notice.value = '';
  const s = selection.value;
  const single = { courtId: court.id, startHour: slot.hour, hours: 1 };
  if (!s || s.courtId !== court.id) return (selection.value = single);

  const end = s.startHour + s.hours;
  if (slot.hour >= s.startHour && slot.hour < end) {
    // Tap inside the selection: trim an end, clear a single hour, or restart from the middle.
    if (s.hours === 1) selection.value = null;
    else if (slot.hour === s.startHour) selection.value = { ...s, startHour: s.startHour + 1, hours: s.hours - 1 };
    else if (slot.hour === end - 1) selection.value = { ...s, hours: s.hours - 1 };
    else selection.value = single;
    return;
  }
  const adjacent = slot.hour === end || slot.hour === s.startHour - 1;
  if (adjacent && s.hours >= maxHours.value) {
    notice.value = `You can book up to ${maxHours.value} hours at a time.`;
    return;
  }
  if (slot.hour === end && isAvailable(court, slot.hour)) selection.value = { ...s, hours: s.hours + 1 };
  else if (slot.hour === s.startHour - 1) selection.value = { ...s, startHour: slot.hour, hours: s.hours + 1 };
  else selection.value = single;
}

function reserve() {
  if (!selection.value) return;
  if (!auth.isLoggedIn || !auth.user?.name) {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ date: date.value, ...selection.value }));
    router.push({ name: 'login', query: { redirect: '/?resume=1' } });
    return;
  }
  submitError.value = '';
  confirmOpen.value = true;
}

async function confirm() {
  submitting.value = true;
  submitError.value = '';
  try {
    const { booking } = await bookingApi.create({ date: date.value, ...selection.value });
    sessionStorage.removeItem(PENDING_KEY);
    router.push({ name: 'booking', params: { ref: booking.referenceNo } });
  } catch (err) {
    submitError.value = errorMessage(err);
    if (errorCode(err) === 'SLOT_TAKEN') load();
  } finally {
    submitting.value = false;
  }
}

onMounted(async () => {
  const saved = route.query.resume ? sessionStorage.getItem(PENDING_KEY) : null;
  if (saved) {
    try {
      const p = JSON.parse(saved);
      resuming = true; // the date watcher would reload and clear the restored selection
      date.value = p.date;
      await load();
      resuming = false;
      selection.value = { courtId: p.courtId, startHour: p.startHour, hours: p.hours };
      const stillFree = selectedSlots.value.length === p.hours && selectedSlots.value.every((s) => s.status === 'available');
      if (stillFree && auth.isLoggedIn) confirmOpen.value = true;
      else if (!stillFree) {
        selection.value = null;
        notice.value = 'Sorry, the time you picked is no longer available. Please choose another.';
      }
    } catch {
      /* ignore bad data */
    }
    sessionStorage.removeItem(PENDING_KEY);
    router.replace({ query: {} });
  } else {
    await load();
    // Late at night (or a closed day) nothing is left today — start on tomorrow instead.
    const g = grid.value;
    const nothingLeftToday =
      g && date.value === manilaToday() && (g.isClosed || g.courts.every((c) => c.slots.every((s) => s.status === 'past')));
    if (nothingLeftToday) date.value = addDays(date.value, 1);
  }
});
</script>

<template>
  <div class="space-y-4 pb-28">
    <section>
      <h1 class="text-2xl font-bold tracking-tight">Book a court</h1>
      <p class="text-sm text-stone-600">
        Pick a day, then tap the hours you want. Pay at the venue.
      </p>
    </section>

    <DateStrip v-model="date" :days="infoStore.info.bookingWindowDays" />

    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <p class="font-semibold">{{ longDate(date) }}</p>
      <div class="flex items-center gap-3 text-xs text-stone-500">
        <span class="flex items-center gap-1"><span class="size-3 rounded bg-white ring-1 ring-brand-200"></span>Open</span>
        <span class="flex items-center gap-1"><span class="size-3 rounded bg-brand-700"></span>Selected</span>
        <span class="flex items-center gap-1"><span class="size-3 rounded bg-stone-200"></span>Booked</span>
      </div>
    </div>

    <p v-if="notice" class="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">{{ notice }}</p>
    <p v-if="loadError" class="error-box">
      {{ loadError }} <button class="ml-1 font-semibold underline" @click="load()">Try again</button>
    </p>

    <div v-if="loading && !grid" class="space-y-2">
      <div v-for="i in 8" :key="i" class="h-11 animate-pulse rounded-xl bg-stone-200"></div>
    </div>
    <template v-else-if="grid">
      <div v-if="grid.isClosed" class="card text-center text-stone-600">Closed on this day.</div>
      <div v-else-if="!grid.courts.length" class="card text-center text-stone-600">No courts available yet.</div>
      <SlotGrid v-else :courts="grid.courts" :selection="selection" :class="{ 'opacity-60': loading }" @tap="onTap" />
    </template>

    <p class="text-center text-xs text-stone-500">
      Up to {{ infoStore.info.maxHoursPerBooking }} hours per booking · {{ infoStore.info.maxActiveBookings }}
      upcoming bookings per player · Bookings are approved by the owner
    </p>

    <!-- Reserve bar -->
    <div
      v-if="selection && selectedCourt"
      class="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div class="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <div class="min-w-0">
          <p class="truncate text-sm font-semibold">
            {{ selectedCourt.name }} · {{ hourRangeLabel(selection.startHour, selection.hours) }}
          </p>
          <p class="text-xs text-stone-600">
            {{ selection.hours }} hr{{ selection.hours > 1 ? 's' : '' }} ·
            <span class="font-semibold text-stone-900">{{ peso(total) }}</span> at the venue
          </p>
        </div>
        <button class="btn-primary shrink-0 px-6" @click="reserve">Reserve</button>
      </div>
    </div>

    <AppModal v-if="confirmOpen" title="Confirm your booking" @close="confirmOpen = false">
      <dl class="space-y-2 text-sm">
        <div class="flex justify-between"><dt class="text-stone-500">Court</dt><dd class="font-semibold">{{ selectedCourt?.name }}</dd></div>
        <div class="flex justify-between"><dt class="text-stone-500">Date</dt><dd class="font-semibold">{{ longDate(date) }}</dd></div>
        <div class="flex justify-between">
          <dt class="text-stone-500">Time</dt>
          <dd class="font-semibold">{{ hourRangeLabel(selection.startHour, selection.hours) }}</dd>
        </div>
        <div class="flex justify-between border-t border-stone-200 pt-2">
          <dt class="text-stone-500">Pay at the venue</dt><dd class="text-base font-bold">{{ peso(total) }}</dd>
        </div>
      </dl>
      <p class="mt-4 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800">
        Your booking will be sent to the owner for approval. We'll hold these slots for you and send an SMS once it's approved.
      </p>
      <p v-if="submitError" class="error-box mt-3">{{ submitError }}</p>
      <div class="mt-5 flex gap-2">
        <button class="btn-secondary flex-1" :disabled="submitting" @click="confirmOpen = false">Back</button>
        <button class="btn-primary flex-1" :disabled="submitting" @click="confirm">
          {{ submitting ? 'Booking…' : 'Confirm booking' }}
        </button>
      </div>
    </AppModal>
  </div>
</template>
