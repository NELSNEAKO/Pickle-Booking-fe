<script setup>
import { useInfoStore } from '@/stores/info';

defineProps({ title: { type: String, default: 'Need to cancel or change your booking?' } });
const infoStore = useInfoStore();
</script>

<template>
  <div class="card space-y-3">
    <div>
      <p class="font-semibold">{{ title }}</p>
      <p class="text-sm text-stone-600">Please contact the owner. Have your reference number ready.</p>
    </div>
    <div class="flex flex-wrap gap-2">
      <a v-if="infoStore.info.contactPhone" :href="`tel:${infoStore.info.contactPhone}`" class="btn-secondary">
        Call {{ infoStore.info.contactPhone }}
      </a>
      <a
        v-if="infoStore.info.messengerUrl"
        :href="infoStore.info.messengerUrl"
        target="_blank"
        rel="noopener"
        class="btn-secondary"
      >
        Message on Messenger
      </a>
      <p v-if="!infoStore.info.contactPhone && !infoStore.info.messengerUrl" class="text-sm text-stone-500">
        Contact details will be posted soon.
      </p>
    </div>
  </div>
</template>
