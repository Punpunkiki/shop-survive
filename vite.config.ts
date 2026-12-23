import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// static host ทั่วไปเติม / ให้ /design เอง ปลั๊กอินนี้ทำให้ dev/preview เหมือนกัน
const redirect: Connect.NextHandleFunction = (req, res, next) => {
  if (req.url === '/design') { res.statusCode = 302; res.setHeader('Location', '/design/'); res.end(); return; }
  next();
};
const designSlash: Plugin = {
  name: 'design-trailing-slash',
  configureServer(s) { s.middlewares.use(redirect); },
  configurePreviewServer(s) { s.middlewares.use(redirect); },
};

export default defineConfig({
  base: './',
  plugins: [react(), designSlash],
  build: { rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), design: resolve(import.meta.dirname, 'design/index.html') } } },
});
