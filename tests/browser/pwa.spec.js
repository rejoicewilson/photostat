import {test,expect} from '@playwright/test';

test('PWA manifest and icons are served and offline launch recovers online',async({page,context})=>{
 await page.goto('/');
 const manifestUrl=await page.locator('link[rel="manifest"]').getAttribute('href');
 const response=await page.request.get(manifestUrl);
 expect(response.headers()['content-type']).toContain('application/manifest+json');
 const manifest=await response.json();
 expect(manifest.display).toBe('standalone');
 expect(manifest.start_url).toBe('/');
 expect(manifest.scope).toBe('/');
 for(const icon of manifest.icons){
  const image=await page.request.get(icon.src);
  expect(image.ok()).toBeTruthy();
  const bytes=await image.body();
  expect(bytes.subarray(1,4).toString()).toBe('PNG');
  const size=Number(icon.sizes.split('x')[0]);
  expect(bytes.readUInt32BE(16)).toBe(size);
  expect(bytes.readUInt32BE(20)).toBe(size);
 }
 await page.evaluate(async()=>{
  await navigator.serviceWorker.ready;
  if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
 });
 await context.setOffline(true);
 await page.goto('/');
 await expect(page.getByRole('heading',{name:"You're offline"})).toBeVisible();
 expect(await page.evaluate(()=>caches.keys())).toEqual([]);
 await context.setOffline(false);
 await page.getByRole('button',{name:/Try again/}).click();
 await expect(page.getByRole('heading',{name:'Sign in',exact:true})).toBeVisible();
});

test('install button uses the browser prompt and hides after installation',async({page})=>{
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'Sign in',exact:true})).toBeVisible();
 await page.evaluate(()=>{
  const event=new Event('beforeinstallprompt',{cancelable:true});
  event.prompt=async()=>{window.installPromptShown=true;};
  event.userChoice=Promise.resolve({outcome:'accepted'});
  window.dispatchEvent(event);
 });
 await page.getByRole('button',{name:'Install app',exact:true}).click();
 expect(await page.evaluate(()=>window.installPromptShown)).toBe(true);
 await expect(page.getByRole('button',{name:'Install app',exact:true})).toHaveCount(0);
});

test('iPhone receives home screen instructions',async({browser})=>{
 const context=await browser.newContext({userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',viewport:{width:390,height:844}});
 const page=await context.newPage();
 await page.goto('http://127.0.0.1:5174/');
 await expect(page.getByText('To install: open in Safari → Share → Add to Home Screen.')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await context.close();
});
