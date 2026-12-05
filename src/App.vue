<script setup>
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useInfoStore } from '@/stores/info';
import { hideSplash } from '@/utils/splash';

const info = useInfoStore();
const router = useRouter();

// The server is already awake here (main.js waits for it). Hide the splash once the facility
// info and the first page are ready, so the switch goes straight from the ball to real content.
onMounted(async () => {
  await Promise.all([info.load(), router.isReady()]);
  hideSplash();
});
</script>

<template>
  <RouterView />
</template>
