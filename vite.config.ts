import basicSsl from '@vitejs/plugin-basic-ssl';
import { defineConfig } from 'vite';

// `npm run dev:https` starts Vite in "https" mode with a local self-signed certificate,
// which WebXR needs on the local network. `npm run dev` keeps serving plain http.
export default defineConfig(({ mode }) => ({
  plugins: mode === 'https' ? [basicSsl()] : [],
}));
