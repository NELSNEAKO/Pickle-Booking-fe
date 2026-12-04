<script setup>
import { useRoute, useRouter } from 'vue-router';
import PinAuthFlow from '@/components/auth/PinAuthFlow.vue';

// Phone + PIN sign-in for players and admins. Unregistered numbers get the one-step sign-up form.
const route = useRoute();
const router = useRouter();

function done() {
  router.replace(String(route.query.redirect || '/'));
}
</script>

<template>
  <div class="mx-auto max-w-sm space-y-4 pt-4">
    <div class="card space-y-4">
      <h1 class="page-title">Sign in</h1>
      <PinAuthFlow @done="done" />
    </div>
  </div>
</template>
