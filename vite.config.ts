import { defineConfig } from 'vite';

// Relative base so that dist/ works from any sub-path of a static host.
export default defineConfig({
  base: './',
});
