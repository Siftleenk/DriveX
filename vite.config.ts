import {defineConfig} from 'vite';
import ssl from '@vitejs/plugin-basic-ssl';
// HTTPS is needed for phone cameras: npm run dev -- --mode phone
export default defineConfig(({mode})=>({plugins:mode==='phone'?[ssl()]:[]}));
