<script setup>
import { computed } from 'vue';
import { addDays, manilaToday, monthShort, weekdayShort } from '@/utils/format';

const props = defineProps({
  modelValue: { type: String, required: true },
  days: { type: Number, default: 7 }, // days ahead after today
});
const emit = defineEmits(['update:modelValue']);

const today = manilaToday();
const dates = computed(() => Array.from({ length: props.days + 1 }, (_, i) => addDays(today, i)));
</script>

<template>
  <!-- Scoreboard tiles: weekday, big day number, month -->
  <div class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Choose a day">
    <button
      v-for="d in dates"
      :key="d"
      type="button"
      role="tab"
      :aria-selected="d === modelValue"
      class="flex w-[3.75rem] shrink-0 flex-col items-center rounded-[10px] border py-2 transition"
      :class="d === modelValue ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink-soft'"
      @click="emit('update:modelValue', d)"
    >
      <span class="text-[11px] font-semibold uppercase tracking-wide" :class="d === modelValue ? 'text-ball' : 'text-stone-600'">
        {{ d === today ? 'Today' : weekdayShort(d) }}
      </span>
      <span class="display text-[1.6rem]">{{ d.slice(8) }}</span>
      <span class="text-[10px] font-semibold uppercase tracking-wide" :class="d === modelValue ? 'text-white/70' : 'text-stone-500'">
        {{ monthShort(d) }}
      </span>
    </button>
  </div>
</template>
