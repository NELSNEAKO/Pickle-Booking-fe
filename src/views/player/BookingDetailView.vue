<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { bookingApi } from '@/api';
import { errorMessage } from '@/api/http';
import ContactOwner from '@/components/ContactOwner.vue';
import ReferenceQr from '@/components/ReferenceQr.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import { useInfoStore } from '@/stores/info';
import { bookingTimeRange, dateTime, longDate, peso } from '@/utils/format';

const route = useRoute();
const infoStore = useInfoStore();
const booking = ref(null);
const error = ref('');
const copied = ref(false);
let poll = null;

const isUpcoming = computed(() => booking.value && new Date(booking.value.endAt) > new Date());
const showQr = computed(() => ['CONFIRMED', 'COMPLETED'].includes(booking.value?.status));

async function load() {
  try {
    booking.value = (await bookingApi.get(route.params.ref)).booking;
    error.value = '';
  } catch (err) {
    error.value = errorMessage(err);
  }
  // While waiting for approval, check every 30 s so the page updates by itself.
  clearInterval(poll);
  if (booking.value?.status === 'PENDING_APPROVAL') poll = setInterval(load, 30000);
}

async function copyRef() {
  try {
    await navigator.clipboard.writeText(booking.value.referenceNo);
    copied.value = true;
    setTimeout(() => (copied.value = false), 1500);
  } catch {
    /* clipboard not available */
  }
}

watch(() => route.params.ref, load, { immediate: true });
onBeforeUnmount(() => clearInterval(poll));
</script>

<template>
  <div class="mx-auto max-w-md space-y-4">
    <p v-if="error" class="error-box">{{ error }}</p>

    <template v-if="booking">
      <div class="card space-y-4 text-center">
        <StatusBadge :status="booking.status" />

        <div>
          <p class="text-xs font-medium uppercase tracking-wider text-stone-500">Reference number</p>
          <button class="mt-1 font-mono text-3xl font-bold tracking-widest text-brand-800" title="Copy" @click="copyRef">
            {{ booking.referenceNo }}
          </button>
          <p class="h-4 text-xs text-stone-500">{{ copied ? 'Copied!' : 'Tap to copy' }}</p>
        </div>

        <div v-if="showQr" class="flex justify-center">
          <ReferenceQr :value="booking.referenceNo" />
        </div>

        <p v-if="booking.status === 'PENDING_APPROVAL'" class="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Your booking was sent to the owner. Your slots are held, and you'll get an SMS once it's approved.
        </p>
        <p v-else-if="booking.status === 'CONFIRMED' && isUpcoming" class="rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800">
          You're all set! Show this reference number or QR code at the counter.
        </p>
        <p v-else-if="booking.status === 'REJECTED'" class="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          Sorry, this booking was not approved.
          <span v-if="booking.rejectReason" class="block font-semibold">Reason: {{ booking.rejectReason }}</span>
        </p>
        <p v-else-if="booking.status === 'EXPIRED'" class="rounded-xl bg-stone-100 px-3 py-2 text-sm text-stone-700">
          This booking wasn't approved in time.
        </p>
        <p v-else-if="booking.status === 'CANCELLED'" class="rounded-xl bg-stone-100 px-3 py-2 text-sm text-stone-700">
          This booking was cancelled.
          <span v-if="booking.cancelReason" class="block">Reason: {{ booking.cancelReason }}</span>
        </p>
      </div>

      <div class="card">
        <dl class="space-y-2 text-sm">
          <div class="flex justify-between gap-3"><dt class="text-stone-500">Venue</dt><dd class="text-right font-semibold">{{ infoStore.info.facilityName }}</dd></div>
          <div v-if="infoStore.info.address" class="flex justify-between gap-3"><dt class="text-stone-500">Address</dt><dd class="text-right">{{ infoStore.info.address }}</dd></div>
          <div class="flex justify-between gap-3"><dt class="text-stone-500">Court</dt><dd class="font-semibold">{{ booking.court.name }}</dd></div>
          <div class="flex justify-between gap-3"><dt class="text-stone-500">Date</dt><dd class="font-semibold">{{ longDate(booking.startAt) }}</dd></div>
          <div class="flex justify-between gap-3"><dt class="text-stone-500">Time</dt><dd class="font-semibold">{{ bookingTimeRange(booking) }}</dd></div>
          <div class="flex justify-between gap-3 border-t border-stone-200 pt-2">
            <dt class="text-stone-500">{{ booking.paidAt ? 'Paid' : 'Pay at the venue' }}</dt>
            <dd class="text-base font-bold">
              {{ peso(booking.totalCentavos) }}
              <span v-if="booking.paidAt" class="text-xs font-semibold text-brand-700">✓ {{ booking.paidMethod }}</span>
            </dd>
          </div>
          <div class="flex justify-between gap-3 text-xs text-stone-500"><dt>Booked</dt><dd>{{ dateTime(booking.createdAt) }}</dd></div>
        </dl>
      </div>

      <ContactOwner v-if="isUpcoming && ['PENDING_APPROVAL', 'CONFIRMED'].includes(booking.status)" />

      <div class="flex gap-2">
        <RouterLink to="/bookings" class="btn-secondary flex-1">My bookings</RouterLink>
        <RouterLink to="/" class="btn-primary flex-1">Book another</RouterLink>
      </div>
    </template>

    <div v-else-if="!error" class="h-64 animate-pulse rounded-2xl bg-stone-200"></div>
  </div>
</template>
