const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  try {
    await page.goto('http://localhost:8083', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);
    
    // Get page title
    const title = await page.title();
    console.log('=== PAGE TITLE ===');
    console.log(title);
    
    // Get all visible text content
    const bodyText = await page.locator('body').innerText();
    console.log('\n=== BODY TEXT (first 3000 chars) ===');
    console.log(bodyText.substring(0, 3000));
    
    // Get all interactive elements
    const elements = await page.locator('button, a, input, select, textarea, [role="button"], [role="link"]').all();
    console.log('\n=== INTERACTIVE ELEMENTS ===');
    for (const el of elements) {
      const tag = await el.evaluate(e => e.tagName.toLowerCase());
      const text = await el.innerText().catch(() => '');
      const type = await el.getAttribute('type').catch(() => '');
      const role = await el.getAttribute('role').catch(() => '');
      const className = await el.getAttribute('class').catch(() => '');
      console.log(`- ${tag}${type ? ` type="${type}"` : ''}${role ? ` role="${role}"` : ''}${className ? ` class="${className.substring(0, 50)}"` : ''}: "${text.substring(0, 100)}"`);
    }
    
    // Get all headings
    const headings = await page.locator('h1, h2, h3, h4, h5, h6').all();
    console.log('\n=== HEADINGS ===');
    for (const h of headings) {
      const tag = await h.evaluate(e => e.tagName.toLowerCase());
      const text = await h.innerText();
      console.log(`- ${tag}: "${text}"`);
    }
    
    // Get main containers
    const containers = await page.locator('main, [role="main"], .container, .main, #main, .content, #content').all();
    console.log('\n=== MAIN CONTAINERS ===');
    for (const c of containers) {
      const tag = await c.evaluate(e => e.tagName.toLowerCase());
      const id = await c.getAttribute('id').catch(() => '');
      const className = await c.getAttribute('class').catch(() => '');
      const role = await c.getAttribute('role').catch(() => '');
      console.log(`- ${tag}${id ? ` id="${id}"` : ''}${className ? ` class="${className.substring(0, 50)}"` : ''}${role ? ` role="${role}"` : ''}`);
    }
    
    // Take screenshot
    await page.screenshot({ path: 'screenshot.png', fullPage: true });
    console.log('\n=== SCREENSHOT SAVED ===');
    console.log('screenshot.png');
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
})();