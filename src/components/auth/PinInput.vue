<script setup>
import { nextTick, ref } from 'vue';

// 6-digit PIN field: numeric keypad on phones, hidden digits, shown as six boxes.
const model = defineModel({ type: String, default: '' });
const props = defineProps({ label: { type: String, default: '6-digit PIN' }, autofocus: Boolean, id: { type: String, default: 'pin' } });
const emit = defineEmits(['complete']);
const input = ref(null);
const show = ref(false);

function onInput(e) {
  const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
  model.value = digits;
  e.target.value = digits;
  if (digits.length === 6) emit('complete', digits);
}

function focus() {
  nextTick(() => input.value?.focus());
}
defineExpose({ focus });
</script>

<template>
  <div>
    <div class="mb-1 flex items-center justify-between">
      <label :for="id" class="label mb-0">{{ props.label }}</label>
      <button type="button" class="text-xs font-semibold text-stone-600 hover:text-ink" @click="show = !show">
        {{ show ? 'Hide' : 'Show' }}
      </button>
    </div>
    <div class="relative" @click="input?.focus()">
      <input
        :id="id"
        ref="input"
        :value="model"
        :type="show ? 'text' : 'password'"
        inputmode="numeric"
        pattern="[0-9]*"
        autocomplete="off"
        maxlength="6"
        :autofocus="autofocus"
        class="absolute inset-0 h-full w-full opacity-0"
        :aria-label="props.label"
        @input="onInput"
      />
      <div class="pointer-events-none grid grid-cols-6 gap-2" aria-hidden="true">
        <div
          v-for="i in 6"
          :key="i"
          class="flex h-12 items-center justify-center rounded-[10px] border-2 bg-white font-display text-2xl font-bold text-ink"
          :class="model.length === i - 1 ? 'border-brand-700' : model.length >= i ? 'border-ink-soft' : 'border-line'"
        >
          <template v-if="model.length >= i">{{ show ? model[i - 1] : '•' }}</template>
        </div>
      </div>
    </div>
  </div>
</template>
