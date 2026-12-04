<script setup>
import { computed, onMounted, ref } from 'vue';
import { bookingApi } from '@/api';
import { errorMessage } from '@/api/http';
import ContactOwner from '@/components/ContactOwner.vue';
import StatusBadge from '@/components/StatusBadge.vue';
import { site } from '@/config/site';
import { bookingTimeRange, longDate, peso } from '@/utils/format';

const bookings = ref([]);
const loading = ref(true);
const error = ref('');

const now = new Date();
const upcoming = computed(() =>
  bookings.value
    .filter((b) => ['AWAITING_PAYMENT', 'PENDING_APPROVAL', 'CONFIRMED'].includes(b.status) && new Date(b.endAt) > now)
    .sort((a, b) => new Date(a.startAt) - new Date(b.startAt)),
);
const past = computed(() => bookings.value.filter((b) => !upcoming.value.includes(b)));

onMounted(async () => {
  try {
    bookings.value = (await bookingApi.mine()).bookings;
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="space-y-6">
    <h1 class="page-title">My bookings</h1>
    <p v-if="error" class="error-box">{{ error }}</p>
    <div v-if="loading" class="space-y-2">
      <div v-for="i in 3" :key="i" class="h-20 animate-pulse rounded-2xl bg-stone-200"></div>
    </div>

    <template v-else>
      <section class="space-y-2">
        <h2 class="text-sm font-semibold uppercase tracking-wide text-stone-500">Upcoming</h2>
        <div v-if="!upcoming.length" class="card text-center text-sm text-stone-600">
          No upcoming bookings. <RouterLink to="/" class="font-semibold text-brand-700 underline">{{ site.headline }}</RouterLink>
        </div>
        <RouterLink
          v-for="b in upcoming"
          :key="b.id"
          :to="{ name: 'booking', params: { ref: b.referenceNo } }"
          class="card flex items-center justify-between gap-3 transition hover:border-brand-500"
        >
          <div class="min-w-0">
            <p class="font-semibold">{{ longDate(b.startAt) }}</p>
            <p class="text-sm text-stone-600">{{ b.court.name }} · {{ bookingTimeRange(b) }}</p>
            <p class="font-mono text-xs text-stone-500">{{ b.referenceNo }}</p>
          </div>
          <div class="shrink-0 space-y-1 text-right">
            <StatusBadge :status="b.status" />
            <p class="text-sm font-semibold">{{ peso(b.totalCentavos) }}</p>
          </div>
        </RouterLink>
      </section>

      <ContactOwner v-if="upcoming.length" />

      <section v-if="past.length" class="space-y-2">
        <h2 class="text-sm font-semibold uppercase tracking-wide text-stone-500">Past</h2>
        <RouterLink
          v-for="b in past"
          :key="b.id"
          :to="{ name: 'booking', params: { ref: b.referenceNo } }"
          class="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/60 px-4 py-3 text-sm"
        >
          <div class="min-w-0">
            <p class="font-medium">{{ longDate(b.startAt) }} · {{ bookingTimeRange(b) }}</p>
            <p class="text-xs text-stone-500">{{ b.court.name }} · <span class="font-mono">{{ b.referenceNo }}</span></p>
          </div>
          <StatusBadge :status="b.status" />
        </RouterLink>
      </section>
    </template>
  </div>
</template>
