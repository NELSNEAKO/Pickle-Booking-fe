<script setup>
import AppIcon from '@/components/ui/AppIcon.vue';

// Shown under a disabled button: says what's still needed, so the grey button isn't a mystery.
defineProps({ items: { type: Array, default: () => [] } });
</script>

<template>
  <p v-if="items.length" class="flex items-start justify-center gap-1.5 text-center text-xs text-stone-500" aria-live="polite">
    <AppIcon name="info" :size="14" class="mt-px" />
    <span>Still needed: {{ items.join(', ') }}</span>
  </p>
</template>
