<script setup>
import StatusBadge from '@/components/StatusBadge.vue';
import AppIcon from '@/components/ui/AppIcon.vue';
import { bookingTimeRange, longDate, peso } from '@/utils/format';

defineProps({
  booking: { type: Object, required: true },
  showDate: { type: Boolean, default: false },
});
defineEmits(['open']);
</script>

<template>
  <button
    type="button"
    class="flex w-full items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-left text-sm transition hover:border-brand-500"
    @click="$emit('open', booking)"
  >
    <div class="min-w-0">
      <p class="font-semibold">
        <span v-if="showDate">{{ longDate(booking.startAt) }} · </span>{{ bookingTimeRange(booking) }} · {{ booking.court.name }}
      </p>
      <p class="truncate text-xs text-stone-600">
        <span class="font-mono">{{ booking.referenceNo }}</span> · {{ booking.user.name || booking.user.phone }}
        <span v-if="booking.user.noShowCount" class="text-red-700">· {{ booking.user.noShowCount }} no-show</span>
      </p>
    </div>
    <div class="shrink-0 space-y-1 text-right">
      <StatusBadge :status="booking.status" />
      <p class="text-xs" :class="booking.paidAt || booking.balanceCentavos === 0 ? 'font-semibold text-brand-700' : 'text-stone-500'">
        <template v-if="booking.balanceCentavos === 0 || booking.paidAt">
          {{ peso(booking.totalCentavos) }} <AppIcon name="check" :size="12" label="Paid" />
        </template>
        <template v-else-if="booking.paidOnlineCentavos">{{ peso(booking.balanceCentavos) }} due</template>
        <template v-else>{{ peso(booking.totalCentavos) }}</template>
      </p>
    </div>
  </button>
</template>
