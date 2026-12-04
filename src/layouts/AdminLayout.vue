<script setup>
import { onBeforeUnmount, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '@/components/ui/AppIcon.vue';
import { site } from '@/config/site';
import { useAdminStore } from '@/stores/admin';
import { useAuthStore } from '@/stores/auth';
import { useInfoStore } from '@/stores/info';

const admin = useAdminStore();
const auth = useAuthStore();
const infoStore = useInfoStore();
const router = useRouter();

const links = [
  { to: '/admin', label: 'Dashboard', exact: true },
  { to: '/admin/approvals', label: 'Approvals', badge: true },
  { to: '/admin/lookup', label: 'Lookup' },
  { to: '/admin/bookings', label: 'Bookings' },
  { to: '/admin/schedule', label: 'Schedule' },
  { to: '/admin/courts', label: 'Courts' },
  { to: '/admin/hours', label: 'Hours & pricing' },
  { to: '/admin/blocks', label: 'Blocks' },
  { to: '/admin/players', label: 'Players' },
  { to: '/admin/settings', label: 'Settings' },
];

async function signOut() {
  await auth.logout();
  router.push('/');
}

onMounted(() => admin.startPolling());
onBeforeUnmount(() => admin.stopPolling());
</script>

<template>
  <div class="min-h-dvh lg:flex">
    <aside class="sticky top-0 z-20 border-b border-white/10 bg-ink text-white lg:h-dvh lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0">
      <div class="flex items-center justify-between gap-2 px-4 py-3 lg:block lg:py-5">
        <RouterLink to="/admin" class="flex min-w-0 items-center gap-2.5">
          <img :src="site.logo" alt="" class="size-7 shrink-0" />
          <span class="display truncate text-lg tracking-[0.03em]">{{ infoStore.info.facilityName }}</span>
        </RouterLink>
        <p class="hidden text-xs text-white/60 lg:mt-1 lg:block">Admin · {{ auth.user?.name }}</p>
        <div class="flex gap-1 text-xs lg:hidden">
          <RouterLink to="/" class="rounded-[8px] px-2 py-1 hover:bg-white/10">Site</RouterLink>
          <button class="rounded-[8px] px-2 py-1 hover:bg-white/10" @click="signOut">Sign out</button>
        </div>
      </div>
      <nav class="flex gap-1 overflow-x-auto px-3 pb-3 text-sm [scrollbar-width:none] lg:flex-col lg:overflow-visible">
        <RouterLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="flex shrink-0 items-center justify-between gap-2 rounded-[8px] px-3 py-2 whitespace-nowrap text-white/75 hover:bg-white/10 hover:text-white"
          :exact-active-class="l.exact ? '!bg-brand-700 !text-white' : ''"
          :active-class="l.exact ? '' : '!bg-brand-700 !text-white'"
        >
          {{ l.label }}
          <span
            v-if="l.badge && admin.pendingCount"
            class="rounded-full bg-amber-400 px-1.5 text-xs font-bold text-ink"
          >{{ admin.pendingCount }}</span>
        </RouterLink>
      </nav>
      <div class="mt-auto hidden space-y-1 px-3 pb-4 text-sm lg:block">
        <RouterLink to="/" class="flex items-center gap-2 rounded-[8px] px-3 py-2 text-white/60 hover:bg-white/10">
          <AppIcon name="arrow-left" /> Booking site
        </RouterLink>
        <button class="block w-full rounded-[8px] px-3 py-2 text-left text-white/60 hover:bg-white/10" @click="signOut">
          Sign out
        </button>
      </div>
    </aside>

    <main class="min-w-0 flex-1 px-4 py-5 lg:px-8">
      <RouterView />
    </main>
  </div>
</template>
