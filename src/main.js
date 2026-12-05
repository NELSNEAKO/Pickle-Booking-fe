import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import { applySiteTheme } from './config/site';
import { router } from './router';
import { showSplashError, waitForServer } from './utils/splash';
import './style.css';

applySiteTheme();

// The pickleball splash (index.html) covers the page while the server wakes up. The app starts only
// once the server answers, so the first schedule load and the sign-in check don't fail on a cold start.
async function start() {
  if (!(await waitForServer())) {
    showSplashError();
    return;
  }
  createApp(App).use(createPinia()).use(router).mount('#app');
}

start();
