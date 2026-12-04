<script setup>
import { useRoute, useRouter } from 'vue-router';
import PinAuthFlow from '@/components/auth/PinAuthFlow.vue';

// Phone + PIN sign-in for players and admins. A new number can create an account here too.
const route = useRoute();
const router = useRouter();

function done() {
  router.replace(String(route.query.redirect || '/'));
}
</script>

<template>
  <div class="mx-auto max-w-sm space-y-4 pt-4">
    <div class="card">
      <PinAuthFlow title="Sign in" @done="done" />
    </div>
  </div>
</template>
