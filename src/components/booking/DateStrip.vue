<script setup>
import { computed } from 'vue';
import { addDays, manilaToday, monthDay, weekdayShort } from '@/utils/format';

const props = defineProps({
  modelValue: { type: String, required: true },
  days: { type: Number, default: 7 }, // days ahead after today
});
const emit = defineEmits(['update:modelValue']);

const today = manilaToday();
const dates = computed(() => Array.from({ length: props.days + 1 }, (_, i) => addDays(today, i)));
</script>

<template>
  <div class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
    <button
      v-for="d in dates"
      :key="d"
      type="button"
      class="flex min-w-16 shrink-0 flex-col items-center rounded-2xl border px-3 py-2 transition"
      :class="
        d === modelValue
          ? 'border-brand-700 bg-brand-700 text-white shadow'
          : 'border-stone-200 bg-white text-stone-700 hover:border-brand-500'
      "
      @click="emit('update:modelValue', d)"
    >
      <span class="text-xs font-medium opacity-80">{{ d === today ? 'Today' : weekdayShort(d) }}</span>
      <span class="text-sm font-bold">{{ monthDay(d) }}</span>
    </button>
  </div>
</template>
