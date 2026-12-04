<script setup>
import { ref } from 'vue';
import AppIcon from '@/components/ui/AppIcon.vue';
import { compressImage, dataUrlBytes } from '@/utils/image';

// Picks a screenshot/photo, shrinks it in the browser and exposes it as a data URL.
const model = defineModel({ type: String, default: '' });
defineProps({ label: { type: String, default: 'Screenshot of your payment' } });
const error = ref('');
const busy = ref(false);
const fileInput = ref(null);

async function onPick(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  error.value = '';
  busy.value = true;
  try {
    const dataUrl = await compressImage(file);
    if (dataUrlBytes(dataUrl) > 2 * 1024 * 1024) throw new Error('That image is too large. Please try a smaller screenshot.');
    model.value = dataUrl;
  } catch (err) {
    error.value = err.message;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div>
    <p class="label">{{ label }}</p>
    <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onPick" />
    <div v-if="model" class="flex items-center gap-3">
      <img :src="model" alt="Selected screenshot" class="h-24 w-24 rounded-xl object-cover ring-1 ring-stone-200" />
      <button type="button" class="btn-secondary btn-sm" @click="fileInput?.click()">Change image</button>
    </div>
    <button
      v-else
      type="button"
      class="flex w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-stone-300 bg-white px-4 py-6 text-sm text-stone-600 hover:border-brand-500"
      :disabled="busy"
      @click="fileInput?.click()"
    >
      <AppIcon name="camera" :size="28" class="text-stone-500" />
      <span class="font-semibold text-stone-800">{{ busy ? 'Preparing image…' : 'Upload screenshot' }}</span>
      <span class="text-xs">From your GCash / Maya / bank app</span>
    </button>
    <p v-if="error" class="error-box mt-2">{{ error }}</p>
  </div>
</template>
