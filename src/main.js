import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import { applySiteTheme } from './config/site';
import { router } from './router';
import './style.css';

applySiteTheme();
createApp(App).use(createPinia()).use(router).mount('#app');
