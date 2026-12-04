// Settings for the automatic browser tests (run them with:  npm test)
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
    testDir: './tests',
    fullyParallel: true,
    reporter: [['list']],
    use: {
        baseURL: 'http://127.0.0.1:4173',
        launchOptions: {
            // lets a computer use a browser it already has (set PW_CHROMIUM_PATH); normally not needed
            executablePath: process.env.PW_CHROMIUM_PATH || undefined,
            args: ['--no-sandbox']
        }
    },
    projects: [
        { name: 'computer', use: { viewport: { width: 1280, height: 800 } } },
        { name: 'phone', use: { ...devices['Pixel 5'] } }
    ],
    webServer: {
        command: 'npx http-server . -p 4173 -c-1 --silent',
        url: 'http://127.0.0.1:4173/index.html',
        reuseExistingServer: !process.env.CI,
        timeout: 60000
    }
});s