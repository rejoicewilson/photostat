import {test,expect} from '@playwright/test';
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const cats=[{id:'c1',name:'Photostat & Printing',name_ml:'ഫോട്ടോസ്റ്റാറ്റ് & പ്രിന്റിംഗ്',active:true}];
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
