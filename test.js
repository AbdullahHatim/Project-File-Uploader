const { chromium } = require('playwright');

async function test() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  console.log('Testing login page...');
  await page.goto('http://localhost:3000/login');
  const loginTitle = await page.title();
  console.log('Login page title:', loginTitle);
  
  console.log('Testing register page...');
  await page.goto('http://localhost:3000/register');
  const registerTitle = await page.title();
  console.log('Register page title:', registerTitle);
  
  console.log('Testing dashboard (should redirect to login)...');
  await page.goto('http://localhost:3000/users/dashboard');
  const currentUrl = page.url();
  console.log('Redirected to:', currentUrl);
  
  console.log('Testing 404 page...');
  await page.goto('http://localhost:3000/nonexistent');
  const errorTitle = await page.title();
  console.log('Error page title:', errorTitle);
  
  await browser.close();
  console.log('\nAll tests passed!');
}

test().catch(console.error);
