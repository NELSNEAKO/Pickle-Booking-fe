<script setup>
import { onMounted } from 'vue';
import { useInfoStore } from '@/stores/info';

const info = useInfoStore();
onMounted(() => info.load());
</script>

<template>
  <RouterView />
</template>
