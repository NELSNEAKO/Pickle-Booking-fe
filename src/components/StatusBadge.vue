<script setup>
import { computed } from 'vue';
import { STATUS_LABELS } from '@/utils/format';

const props = defineProps({ status: { type: String, required: true } });

const styles = {
  AWAITING_PAYMENT: 'bg-orange-100 text-orange-800 ring-orange-200',
  PENDING_APPROVAL: 'bg-amber-100 text-amber-800 ring-amber-200',
  CONFIRMED: 'bg-brand-100 text-brand-800 ring-brand-200',
  COMPLETED: 'bg-sky-100 text-sky-800 ring-sky-200',
  REJECTED: 'bg-red-100 text-red-700 ring-red-200',
  CANCELLED: 'bg-stone-200 text-stone-700 ring-stone-300',
  EXPIRED: 'bg-stone-200 text-stone-700 ring-stone-300',
  NO_SHOW: 'bg-red-100 text-red-700 ring-red-200',
};
const cls = computed(() => styles[props.status] || styles.CANCELLED);
</script>

<template>
  <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1" :class="cls">
    {{ STATUS_LABELS[status] || status }}
  </span>
</template>
