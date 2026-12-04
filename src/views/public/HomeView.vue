<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { publicApi } from '@/api';
import { errorMessage } from '@/api/http';
import AppModal from '@/components/AppModal.vue';
import PinAuthFlow from '@/components/auth/PinAuthFlow.vue';
import DateStrip from '@/components/booking/DateStrip.vue';
import SlotGrid from '@/components/booking/SlotGrid.vue';
import { site } from '@/config/site';
import { useAuthStore } from '@/stores/auth';
import { useInfoStore } from '@/stores/info';
import { saveCheckout } from '@/utils/checkout';
import { addDays, hourRangeLabel, longDate, manilaToday, peso } from '@/utils/format';

const router = useRouter();
const auth = useAuthStore();
const infoStore = useInfoStore();

const date = ref(manilaToday());
const grid = ref(null);
const loading = ref(false);
const loadError = ref('');
const selection = ref(null);
const notice = ref('');
const authOpen = ref(false);

const maxHours = computed(() => grid.value?.maxHoursPerBooking ?? infoStore.info.maxHoursPerBooking);
const selectedCourt = computed(() => grid.value?.courts.find((c) => c.id === selection.value?.courtId));
const selectedSlots = computed(() => {
  const s = selection.value;
  if (!s || !selectedCourt.value) return [];
  return selectedCourt.value.slots.filter((x) => x.hour >= s.startHour && x.hour < s.startHour + s.hours);
});
const total = computed(() => selectedSlots.value.reduce((sum, s) => sum + s.priceCentavos, 0));

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    grid.value = await publicApi.availability(date.value);
    selection.value = null;
  } catch (err) {
    loadError.value = errorMessage(err);
  } finally {
    loading.value = false;
  }
}

watch(date, () => {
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

// Signed-out players sign in (or create an account) in a pop-up first, then go to checkout.
function reserve() {
  if (!selection.value || !selectedCourt.value) return;
  if (!auth.isLoggedIn) {
    authOpen.value = true;
    return;
  }
  goToCheckout();
}

function onSignedIn() {
  authOpen.value = false;
  goToCheckout();
}

// Hand the selection to the checkout page (summary → payment).
function goToCheckout() {
  saveCheckout({
    date: date.value,
    courtId: selection.value.courtId,
    courtName: selectedCourt.value.name,
    startHour: selection.value.startHour,
    hours: selection.value.hours,
    totalCentavos: total.value,
  });
  router.push({ name: 'checkout' });
}

onMounted(async () => {
  await load();
  // Late at night (or a closed day) nothing is left today — start on tomorrow instead.
  const g = grid.value;
  const nothingLeftToday =
    g && date.value === manilaToday() && (g.isClosed || g.courts.every((c) => c.slots.every((s) => s.status === 'past')));
  if (nothingLeftToday) date.value = addDays(date.value, 1);
});
</script>

<template>
  <div class="space-y-4 pb-28">
    <section>
      <h1 class="text-2xl font-bold tracking-tight">{{ site.headline }}</h1>
      <p class="text-sm text-stone-600">{{ site.tagline }}</p>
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
      Up to {{ infoStore.info.maxHoursPerBooking }} hours per booking · Pay by QR (any amount, rest at the venue) ·
      Bookings are confirmed by the owner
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
            <span class="font-semibold text-stone-900">{{ peso(total) }}</span>
          </p>
        </div>
        <button class="btn-primary shrink-0 px-6" @click="reserve">Reserve</button>
      </div>
    </div>

    <AppModal v-if="authOpen" title="Sign in to book" @close="authOpen = false">
      <PinAuthFlow
        intro="Sign in with your mobile number and PIN. New here? We'll help you create an account in one step."
        show-cancel
        @done="onSignedIn"
        @cancel="authOpen = false"
      />
    </AppModal>
  </div>
</template>
