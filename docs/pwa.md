# Phone installation

After deployment, open https://photostat-app.vercel.app on the phone.

- Android Chrome: tap **Install app** on the login page when offered, or use the browser menu's **Install app / Add to Home screen** option.
- iPhone/iPad: open in Safari, tap **Share → Add to Home Screen**, then **Add**.
- Launch the e-Waves icon from the home screen. It opens in its own app window.

Installation availability and menu labels depend on the browser. Installation does not require an app store. Login and all shop operations still require internet. The service worker uses the network and shows a bilingual reconnect screen if navigation fails; it does not cache API responses, credentials, reports or application pages. Existing local entry drafts retain their current behavior.

App metadata is in `public/manifest.webmanifest`; icons in `public/icons` are resized from the existing shop logo. The maskable variant includes extra padding for Android icon cropping. Registration runs only in production builds (including Vite preview). Keep the service worker at `/sw.js` for root scope. New app loads use network assets so deployments do not leave a cached application shell behind.

Verify with `npm run build` and `npx playwright test` (using the configured local Playwright browser path).
