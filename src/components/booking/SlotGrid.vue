<script setup>
import { computed } from 'vue';
import { hourLabel } from '@/utils/format';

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

// Selected = ball yellow with an ink outline (the player's pick). Open stays quiet; Booked is ink.
function cellClass(court, slot) {
  if (isSelected(court, slot.hour)) return 'bg-ball text-ink ring-2 ring-ink font-semibold';
  switch (slot.status) {
    case 'available':
      return 'bg-white text-stone-500 ring-1 ring-line hover:text-ink hover:ring-ink-soft active:bg-ball/40';
    case 'booked':
      return 'bg-ink-soft text-white/80 font-medium cursor-not-allowed';
    case 'blocked':
      return 'bg-chalk text-stone-600 cursor-not-allowed ring-1 ring-line [background-image:repeating-linear-gradient(45deg,transparent,transparent_6px,rgba(20,33,28,.06)_6px,rgba(20,33,28,.06)_12px)]';
    default:
      return 'bg-transparent text-stone-300 cursor-not-allowed';
  }
}

// No prices in the grid: "Open" / "Selected". The total shows in the Reserve bar.
function cellText(court, slot) {
  if (slot.status === 'available') return isSelected(court, slot.hour) ? 'Selected' : 'Open';
  if (slot.status === 'booked') return 'Booked';
  if (slot.status === 'blocked') return 'Closed';
  return '—';
}
</script>

<template>
  <div class="overflow-x-auto rounded-[14px] border border-line bg-white">
    <table class="w-full border-separate border-spacing-1 text-center text-sm">
      <thead>
        <tr>
          <th class="sticky left-0 z-10 w-12 bg-white pl-1 text-left text-[11px] font-semibold uppercase tracking-wide text-stone-500">Time</th>
          <th v-for="court in courts" :key="court.id" class="min-w-[3.75rem] px-0.5 pt-1 pb-1.5">
            <span class="display block text-[15px] text-ink">{{ court.name }}</span>
            <span class="block text-[10px] font-semibold uppercase tracking-wide text-stone-500">{{ court.type.toLowerCase() }}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="hour in hours" :key="hour">
          <th class="sticky left-0 z-10 bg-white pl-1 text-left font-display text-[15px] font-semibold whitespace-nowrap text-stone-600">
            {{ hourLabel(hour) }}
          </th>
          <td v-for="court in courts" :key="court.id" class="p-0">
            <button
              type="button"
              class="h-11 w-full rounded-[7px] text-xs transition"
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
