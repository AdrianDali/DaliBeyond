import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// En desarrollo Vite reenvía /api y /admin al backend Django, así el front y la API comparten
// origen: la cookie de sesión y el CSRF del panel de staff funcionan sin configurar CORS.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_PROXY_TARGET || 'http://localhost:8000';
  const proxy = Object.fromEntries(
    ['/api', '/admin', '/static'].map((path) => [path, { target, changeOrigin: false }]),
  );
  return {
    plugins: [react()],
    server: { port: Number(env.VITE_PORT) || 5173, proxy },
    preview: { proxy },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('@mui/x-charts')) return 'charts';
            // Three.js y React Three Fiber quedan fuera de los grupos manuales: así viajan solo en el
            // fragmento diferido del lienzo 3D y únicamente los descarga la pantalla de Beyond Challenge.
            if (/node_modules\/(three|@react-three|react-reconciler|its-fine|suspend-react|zustand|react-use-measure)\//.test(id)) return undefined;
            if (id.includes('@mui') || id.includes('@emotion')) return 'mui';
            if (id.includes('node_modules')) return 'vendor';
            return undefined;
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/setupTests.js',
      css: false,
    },
  };
});
