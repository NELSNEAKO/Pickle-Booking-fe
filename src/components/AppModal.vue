<script setup>
import { onBeforeUnmount, onMounted } from 'vue';
import AppIcon from '@/components/ui/AppIcon.vue';

defineProps({ title: { type: String, default: '' } });
const emit = defineEmits(['close']);

function onKey(e) {
  if (e.key === 'Escape') emit('close');
}
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" @click.self="emit('close')">
      <div
        class="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl"
        role="dialog"
        aria-modal="true"
      >
        <div class="mb-4 flex items-start justify-between gap-3">
          <h2 class="text-lg font-bold">{{ title }}</h2>
          <button class="-mr-2 -mt-1 rounded-lg p-2 text-stone-500 hover:bg-stone-100" aria-label="Close" @click="emit('close')">
            <AppIcon name="x" :size="18" />
          </button>
        </div>
        <slot />
      </div>
    </div>
  </Teleport>
</template>
