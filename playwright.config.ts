import { defineConfig } from '@playwright/test'

const dev = 'http://127.0.0.1:5173'
const preview = 'http://127.0.0.1:4174'

export default defineConfig({
  testDir: './tests/e2e',
  webServer: [
    {
      command: 'npm run dev -- --strictPort',
      url: dev,
      reuseExistingServer: !process.env.CI,
    },
    { command: 'npm run preview -- --host 127.0.0.1 --port 4174 --strictPort', url: preview },
  ],
  projects: [
    { name: 'dev', use: { baseURL: dev } },
    { name: 'production', use: { baseURL: preview } },
  ],
})
