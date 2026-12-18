import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const htmlPages = [
  'index.html',
  'rooms.html',
  'room-details.html',
  'booking.html',
  'payment.html',
  'track-booking.html',
  'invoice.html',
  'admin-login.html',
  'staff-dashboard.html',
  'admin-dashboard.html',
];

export default defineConfig(() => {
  const inputEntries = Object.fromEntries(
    htmlPages.map((page) => [page.replace('.html', ''), path.resolve(__dirname, page)])
  );

  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'copy-unbundled-static-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const dirsToCopy = [
            {src: path.resolve(__dirname, 'src/assets'), dest: path.resolve(distDir, 'src/assets')},
            {src: path.resolve(__dirname, 'css'), dest: path.resolve(distDir, 'css')},
            {src: path.resolve(__dirname, 'js'), dest: path.resolve(distDir, 'js')},
          ];
          for (const item of dirsToCopy) {
            if (fs.existsSync(distDir) && fs.existsSync(item.src)) {
              fs.cpSync(item.src, item.dest, {recursive: true, force: true});
            }
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        input: inputEntries,
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
