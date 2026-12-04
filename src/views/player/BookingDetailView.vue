<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { bookingApi } from '@/api';
import { errorMessage } from '@/api/http';
import ContactOwner from '@/components/ContactOwner.vue';
import ReferenceQr from '@/components/ReferenceQr.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import AppIcon from '@/components/ui/AppIcon.vue';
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

        <!-- The ticket: reference number on ink, like a scoreboard -->
        <div class="rounded-[12px] bg-ink px-4 py-3 text-white">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-white/70">Reference number</p>
          <button class="display mt-1 text-[2.4rem] tracking-[0.08em] text-ball" title="Copy reference number" @click="copyRef">
            {{ booking.referenceNo }}
          </button>
          <p class="h-4 text-xs text-white/70">{{ copied ? 'Copied' : 'Tap to copy' }}</p>
        </div>

        <div v-if="showQr" class="flex justify-center">
          <ReferenceQr :value="booking.referenceNo" />
        </div>

        <div v-if="booking.status === 'AWAITING_PAYMENT'" class="space-y-2 rounded-[10px] bg-orange-50 px-3 py-2 text-sm text-orange-900">
          <p>Your slot is held while you pay. Send your payment proof to finish booking.</p>
          <RouterLink :to="{ name: 'checkout', query: { ref: booking.referenceNo } }" class="btn-primary btn-sm">Continue to payment</RouterLink>
        </div>
        <p v-else-if="booking.status === 'PENDING_APPROVAL'" class="rounded-[10px] bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Thanks! We got your payment proof. The owner will check it and confirm your booking by email. Your slot is held until then.
        </p>
        <p v-else-if="booking.status === 'CONFIRMED' && isUpcoming" class="rounded-[10px] bg-brand-50 px-3 py-2 text-sm text-brand-800">
          You're all set! Show this reference number or QR code at the counter.
        </p>
        <p v-else-if="booking.status === 'REJECTED'" class="rounded-[10px] bg-red-50 px-3 py-2 text-sm text-red-700">
          Sorry, this booking was not approved.
          <span v-if="booking.rejectReason" class="block font-semibold">Reason: {{ booking.rejectReason }}</span>
        </p>
        <p v-else-if="booking.status === 'EXPIRED'" class="rounded-[10px] bg-chalk px-3 py-2 text-sm text-stone-700">
          {{ booking.proofSubmittedAt ? "This booking wasn't approved in time." : 'Payment was not sent in time, so the slot was released.' }}
        </p>
        <p v-else-if="booking.status === 'CANCELLED'" class="rounded-[10px] bg-chalk px-3 py-2 text-sm text-stone-700">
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
          <div class="flex justify-between gap-3 border-t border-line pt-2">
            <dt class="text-stone-500">Total</dt><dd class="font-semibold">{{ peso(booking.totalCentavos) }}</dd>
          </div>
          <div v-if="booking.proofSubmittedAt" class="flex justify-between gap-3">
            <dt class="text-stone-500">Paid online</dt>
            <dd class="font-semibold">{{ peso(booking.paidOnlineCentavos) }} <span class="text-xs text-stone-500">({{ booking.paymentMethodLabel }})</span></dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="text-stone-500">Balance at the venue</dt>
            <dd class="text-base font-bold">
              <template v-if="booking.balanceCentavos === 0">
                <span class="text-brand-700"><AppIcon name="check" :size="14" /> Fully paid</span>
              </template>
              <template v-else>
                {{ peso(booking.balanceCentavos) }}
                <span v-if="booking.paidAt" class="text-xs font-semibold text-brand-700"><AppIcon name="check" :size="12" /> paid</span>
              </template>
            </dd>
          </div>
          <div v-if="booking.proofUrl" class="flex items-center justify-between gap-3">
            <dt class="text-stone-500">Your proof</dt>
            <dd><a :href="booking.proofUrl" target="_blank" rel="noopener"><img :src="booking.proofUrl" alt="Payment proof" class="h-16 w-16 rounded-lg object-cover ring-1 ring-line" /></a></dd>
          </div>
          <div class="flex justify-between gap-3 text-xs text-stone-500"><dt>Booked</dt><dd>{{ dateTime(booking.createdAt) }}</dd></div>
        </dl>
      </div>

      <ContactOwner v-if="isUpcoming && ['AWAITING_PAYMENT', 'PENDING_APPROVAL', 'CONFIRMED'].includes(booking.status)" />

      <div class="flex gap-2">
        <RouterLink to="/bookings" class="btn-secondary flex-1">My bookings</RouterLink>
        <RouterLink to="/" class="btn-primary flex-1">Book another</RouterLink>
      </div>
    </template>

    <div v-else-if="!error" class="h-64 animate-pulse rounded-[14px] bg-stone-200"></div>
  </div>
</template>
