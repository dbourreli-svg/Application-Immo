import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `base` doit correspondre au nom du dépôt : GitHub Pages sert le site depuis
// https://<utilisateur>.github.io/Application-Immo/ et non depuis la racine.
export default defineConfig({
  base: '/Application-Immo/',
  plugins: [react()],
})
