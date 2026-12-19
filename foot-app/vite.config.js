import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // Настраиваем прокси для перенаправления запросов
    proxy: {
      // Все запросы, начинающиеся с /api, уйдут на бэкенд
      '/api': {
        target: 'http://localhost:3000', // Укажи порт твоего Express-сервера (3000 или 5000)
        changeOrigin: true,              // Меняет заголовок Host, чтобы сервер принял запрос
      },
      // Если будем выводить загруженные картинки/логотипы, проксируем и /uploads
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      }
    }
  }
})