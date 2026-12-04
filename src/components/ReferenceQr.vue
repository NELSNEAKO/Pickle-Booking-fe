<script setup>
import QRCode from 'qrcode';
import { ref, watchEffect } from 'vue';
import { site } from '@/config/site';

const props = defineProps({ value: { type: String, required: true }, size: { type: Number, default: 180 } });
const src = ref('');

watchEffect(async () => {
  src.value = await QRCode.toDataURL(props.value, {
    width: props.size * 2,
    margin: 1,
    color: { dark: site.colors.primary, light: '#ffffff' },
  });
});
</script>

<template>
  <img v-if="src" :src="src" :width="size" :height="size" :alt="`QR code for ${value}`" class="rounded-lg" />
</template>
