<script setup>
import { useRouter } from 'vue-router';
import { site } from '@/config/site';
import { useAuthStore } from '@/stores/auth';
import { useInfoStore } from '@/stores/info';

const auth = useAuthStore();
const infoStore = useInfoStore();
const router = useRouter();

async function signOut() {
  await auth.logout();
  router.push({ name: 'home' });
}

const navLink = 'rounded-[8px] px-2.5 py-1.5 text-white/85 hover:bg-white/10 hover:text-white';
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <header class="court-line sticky top-0 z-20 bg-brand-700 text-white">
      <div class="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 pt-3 pb-4">
        <RouterLink to="/" class="flex min-w-0 items-center gap-2.5">
          <img :src="site.logo" alt="" class="size-8 shrink-0" />
          <!-- On phones the signed-in menu needs the room, so the logo stands in for the name. -->
          <span class="display truncate text-xl tracking-[0.03em]" :class="auth.isLoggedIn ? 'hidden sm:inline' : ''">
            {{ infoStore.info.facilityName }}
          </span>
        </RouterLink>
        <nav class="flex shrink-0 items-center gap-0.5 text-sm font-medium">
          <RouterLink v-if="auth.isAdmin" to="/admin" :class="navLink">Admin</RouterLink>
          <RouterLink v-if="auth.isLoggedIn" to="/bookings" :class="navLink" active-class="!bg-white/15 !text-white">
            My bookings
          </RouterLink>
          <RouterLink v-if="auth.isLoggedIn" to="/account" :class="navLink" active-class="!bg-white/15 !text-white">
            Account
          </RouterLink>
          <button v-if="auth.isLoggedIn" :class="navLink" @click="signOut">Sign out</button>
          <RouterLink v-else to="/login" class="btn-ball btn-sm">Sign in</RouterLink>
        </nav>
      </div>
    </header>

    <main class="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      <RouterView />
    </main>

    <footer class="border-t border-line">
      <div class="mx-auto flex max-w-3xl flex-wrap items-end justify-between gap-3 px-4 py-5 text-xs text-stone-600">
        <div class="space-y-1">
          <p class="display text-base text-ink">{{ infoStore.info.facilityName }}</p>
          <p v-if="infoStore.info.address">{{ infoStore.info.address }}</p>
          <p v-if="infoStore.info.contactPhone">
            Contact: <a :href="`tel:${infoStore.info.contactPhone}`" class="font-semibold text-brand-700 underline">{{ infoStore.info.contactPhone }}</a>
          </p>
        </div>
        <RouterLink to="/privacy" class="underline hover:text-ink">Privacy Policy</RouterLink>
      </div>
    </footer>
  </div>
</template>
