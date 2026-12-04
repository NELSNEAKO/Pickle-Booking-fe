<script setup>
import { computed } from 'vue';
import { hourLabel, peso } from '@/utils/format';

const props = defineProps({
  courts: { type: Array, required: true },
  selection: { type: Object, default: null }, // { courtId, startHour, hours }
});
const emit = defineEmits(['tap']);

const hours = computed(() => props.courts[0]?.slots.map((s) => s.hour) ?? []);

function slotOf(court, hour) {
  return court.slots.find((s) => s.hour === hour);
}

function isSelected(court, hour) {
  const s = props.selection;
  return s && s.courtId === court.id && hour >= s.startHour && hour < s.startHour + s.hours;
}

function cellClass(court, slot) {
  if (isSelected(court, slot.hour)) return 'bg-brand-700 text-white ring-2 ring-brand-800 font-semibold';
  switch (slot.status) {
    case 'available':
      return 'bg-white text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50 active:bg-brand-100';
    case 'booked':
      return 'bg-stone-200 text-stone-500 cursor-not-allowed';
    case 'blocked':
      return 'bg-stone-100 text-stone-400 cursor-not-allowed [background-image:repeating-linear-gradient(45deg,transparent,transparent_6px,rgba(0,0,0,.04)_6px,rgba(0,0,0,.04)_12px)]';
    default:
      return 'bg-stone-50 text-stone-300 cursor-not-allowed';
  }
}

// Prices stay hidden until a slot is tapped; open slots just say "Open".
function cellText(court, slot) {
  if (slot.status === 'available') return isSelected(court, slot.hour) ? peso(slot.priceCentavos) : 'Open';
  if (slot.status === 'booked') return 'Booked';
  if (slot.status === 'blocked') return 'Closed';
  return '—';
}
</script>

<template>
  <div class="overflow-x-auto rounded-2xl border border-stone-200 bg-stone-50">
    <table class="w-full border-separate border-spacing-1 text-center text-sm">
      <thead>
        <tr>
          <th class="sticky left-0 z-10 w-12 bg-stone-50 pl-1 text-left text-xs font-medium text-stone-500">Time</th>
          <th v-for="court in courts" :key="court.id" class="min-w-[3.75rem] px-0.5 pb-1 text-xs font-semibold text-stone-700">
            {{ court.name }}
            <span class="block text-[10px] font-normal uppercase tracking-wide text-stone-400">{{ court.type.toLowerCase() }}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="hour in hours" :key="hour">
          <th class="sticky left-0 z-10 bg-stone-50 pl-1 text-left text-[11px] font-medium whitespace-nowrap text-stone-600">
            {{ hourLabel(hour) }}
          </th>
          <td v-for="court in courts" :key="court.id" class="p-0">
            <button
              type="button"
              class="h-11 w-full rounded-xl text-xs transition"
              :class="cellClass(court, slotOf(court, hour))"
              :disabled="slotOf(court, hour).status !== 'available'"
              :aria-pressed="isSelected(court, hour)"
              :aria-label="`${court.name} ${hourLabel(hour)} ${cellText(court, slotOf(court, hour))}`"
              @click="emit('tap', court, slotOf(court, hour))"
            >
              {{ cellText(court, slotOf(court, hour)) }}
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
