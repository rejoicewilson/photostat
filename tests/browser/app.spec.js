import {test,expect} from '@playwright/test';
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const cats=[{id:'c1',name:'Photostat & Printing',name_ml:'ഫോട്ടോസ്റ്റാറ്റ് & പ്രിന്റിംഗ്',active:true},{id:'c2',name:'Online Services',name_ml:'ഓൺലൈൻ സേവനങ്ങൾ',active:true}];
async function mock(page,role='staff'){
 page.on('pageerror',error=>console.log('PAGE ERROR:',error.message));
 await page.route('**/api/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  const data=path==='/api/login'?{access_token:'test',refresh_token:'refresh'}:path==='/api/me'?{id:'u1',username:role,name:'Rejoice',role,active:true}:path==='/api/categories'?cats:path==='/api/staff'?[{id:'u1',name:'Rejoice',role:'staff',active:true}]:path==='/api/entries'?[{id:'e1',staff_id:'u1',category_id:'c1',description:'Photocopy',amount:20,payment:'Cash',created_at:today+'T10:00:00+05:30',version:1}]:[];
  await route.fulfill({json:data});
 });
 await page.goto('/');await page.locator('input[autocomplete="username"]').fill(role);await page.locator('input[autocomplete="current-password"]').fill('password123');await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page.getByRole('heading',{name:role==='admin'?'Reports':'My entries',exact:true,level:1})).toBeVisible();
}
test('staff records a draft and edits only entries without admin menus',async({page})=>{
 await mock(page);await expect(page.getByText('Photocopy',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Reports',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Record entry',exact:true}).click();await page.getByLabel('Service / item name').fill('Birth certificate');await page.getByLabel('Total amount').fill('150');await page.getByRole('button',{name:'Cancel',exact:true}).click();await page.getByRole('button',{name:'Record entry',exact:true}).click();await expect(page.getByLabel('Service / item name')).toHaveValue('Birth certificate');
});
test('admin sees summaries, staff and category management',async({page})=>{await mock(page,'admin');await expect(page.getByText('₹20.00').first()).toBeVisible();await page.getByRole('button',{name:'Categories',exact:true}).click();await expect(page.getByRole('button',{name:'Add category',exact:true})).toBeVisible();});
test('mobile language switch and login have no horizontal overflow',async({page})=>{await page.setViewportSize({width:390,height:844});await mock(page);await expect(page.locator('body')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();await page.getByRole('button',{name:'മലയാളം',exact:true}).click();await expect(page.getByRole('heading',{name:'എന്റെ എൻട്രികൾ',exact:true,level:1})).toBeVisible();await page.screenshot({path:'test-results/staff-mobile.png',fullPage:true});});
test('admin PDF download is a real PDF file',async({page})=>{await mock(page,'admin');const downloaded=page.waitForEvent('download');await page.getByRole('button',{name:'Download PDF',exact:true}).click();const download=await downloaded;expect(download.suggestedFilename()).toMatch(/\.pdf$/);});
test('redesigned login fits desktop and mobile and toggles password visibility',async({page})=>{
 await page.goto('/');
 const password=page.locator('input[autocomplete="current-password"]');
 await password.fill('private-password');
 await page.getByRole('button',{name:'Show password',exact:true}).click();
 await expect(password).toHaveAttribute('type','text');
 await expect(password).toHaveValue('private-password');
 await page.getByRole('button',{name:'Hide password',exact:true}).click();
 await expect(password).toHaveAttribute('type','password');
 await password.fill('');
 for(const [name,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
  await page.setViewportSize({width,height});
  await expect(page.getByRole('heading',{name:'Sign in',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
  await page.screenshot({path:`test-results/login-${name}.png`,fullPage:true});
 }
});
for(const role of ['admin','staff'])test(`${role} month preset sets valid dates and requests the current month`,async({page})=>{
 await mock(page,role);
 const monthStart=today.slice(0,7)+'-01';
 const request=page.waitForRequest(req=>{
  const url=new URL(req.url());
  return url.pathname==='/api/entries'&&url.searchParams.get('start')===monthStart&&url.searchParams.get('end')===today;
 });
 await page.getByRole('button',{name:'This month',exact:true}).click();
 await request;
 await expect(page.getByLabel('From',{exact:true})).toHaveValue(monthStart);
 await expect(page.getByLabel('To',{exact:true})).toHaveValue(today);
});

test('staff mobile cards and fixed record action work on small phones',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await mock(page);
 await expect(page.locator('.mobile-entry-card').getByText('Photocopy',{exact:true})).toBeVisible();
 await expect(page.locator('.mobile-entry-card').getByText('₹20.00',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Record entry',exact:true}).click();
 await expect(page.getByRole('dialog')).toBeVisible();
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 await page.getByRole('button',{name:'Edit: Photocopy',exact:true}).click();
 await expect(page.getByLabel('Service / item name')).toHaveValue('Photocopy');
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 for(const width of [320,390,750]){
  await page.setViewportSize({width,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'test-results/staff-mobile-modern.png',fullPage:true});
 await page.getByRole('button',{name:'മലയാളം',exact:true}).click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.screenshot({path:'test-results/staff-mobile-modern-ml.png',fullPage:true});
 for(const width of [320,390,750]){
  await page.setViewportSize({width,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
});

test('staff reference design displays the real empty state and keeps date filters usable',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await mock(page);
 await page.route('**/api/entries?**',route=>route.fulfill({json:[]}));
 await page.getByRole('button',{name:'This month',exact:true}).click();
 await expect(page.getByRole('heading',{name:'No entries found',exact:true})).toBeVisible();
 await expect(page.getByLabel('From',{exact:true})).toHaveValue(today.slice(0,7)+'-01');
 await expect(page.locator('.mobile-records-heading h2')).toHaveText('Entries0');
 await page.screenshot({path:'test-results/staff-reference-empty.png',fullPage:true});
 await page.getByRole('button',{name:'മലയാളം',exact:true}).click();
 await expect(page.getByRole('heading',{name:'എൻട്രികളൊന്നും കണ്ടെത്തിയില്ല',exact:true})).toBeVisible();
 for(const width of [320,390,750]){
  await page.setViewportSize({width,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
});

test('admin reports adapt to mobile and preserve filters, chart totals and navigation',async({page})=>{
 await page.setViewportSize({width:1440,height:1000});
 await mock(page,'admin');
 await expect(page.locator('.admin-donut')).toHaveAttribute('aria-label','Total collected: ₹20.00');
 await page.route('**/api/entries?**',route=>{
  const payment=new URL(route.request().url()).searchParams.get('payment');
  const data=[
  {id:'e1',staff_id:'u1',category_id:'c1',description:'Photocopy',amount:20,payment:'Cash',created_at:today+'T10:00:00+05:30',version:1},
  {id:'e2',staff_id:'u1',category_id:'c2',description:'Birth certificate',amount:30,payment:'UPI',created_at:today+'T11:00:00+05:30',version:1},
  ];return route.fulfill({json:payment?data.filter(row=>row.payment===payment):data});
 });
 await page.getByLabel('From',{exact:true}).fill('2026-01-01');
 const request=page.waitForRequest(req=>req.url().includes('/api/entries?')&&req.url().includes('start=2026-01-01'));
 await page.getByRole('button',{name:'Apply filters',exact:true}).click();
 await request;
 await expect(page.locator('.admin-range')).toContainText('01 Jan 2026');
 await expect(page.locator('.admin-donut')).toHaveAttribute('aria-label','Total collected: ₹50.00');
 await expect(page.locator('.admin-chart-legend')).toContainText('40%');
 await expect(page.locator('.admin-chart-legend')).toContainText('60%');
 await page.screenshot({path:'test-results/admin-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
 await page.screenshot({path:'test-results/admin-mobile.png',fullPage:true});
 await page.getByRole('combobox',{name:/Payment method/}).click();
 await page.getByRole('option',{name:'UPI',exact:true}).click();
 const filteredRequest=page.waitForRequest(req=>req.url().includes('/api/entries?')&&req.url().includes('payment=UPI'));
 await page.getByRole('button',{name:'Apply filters',exact:true}).click();
 await filteredRequest;
 await expect(page.locator('.admin-donut')).toHaveAttribute('aria-label','Total collected: ₹30.00');
 await page.getByRole('button',{name:'Staff',exact:true}).click();
 await expect(page.getByRole('button',{name:'Add staff',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Categories',exact:true}).click();
 await expect(page.getByRole('button',{name:'Add category',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Open menu',exact:true}).click();
 await expect(page.getByRole('button',{name:'Sign out',exact:true}).last()).toBeVisible();
 await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'Entries',exact:true}).click();
 await expect(page.locator('.admin-entry-list').getByText('Birth certificate',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'മലയാളം',exact:true}).click();
 await expect(page.getByRole('heading',{name:'എൻട്രികൾ',exact:true,level:1})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
 await page.screenshot({path:'test-results/admin-mobile-ml.png',fullPage:true});
 await page.getByRole('button',{name:'റിപ്പോർട്ടുകൾ',exact:true}).click();
 await expect(page.getByRole('heading',{name:'റിപ്പോർട്ടുകൾ',exact:true,level:1})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
 await page.screenshot({path:'test-results/admin-reports-mobile-ml.png',fullPage:true});
 for(const width of [320,390,750]){
  await page.setViewportSize({width,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
});
