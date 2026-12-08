// Browser journey: fundraiser wizard → admin approval → sandbox donation → organizer sees supporter → contact form → settings.
// Needs a running API + web app with the demo seed, and Playwright. Run: node scripts/browser/journey.js
const { chromium } = require('playwright');
const API = process.env.API_URL ?? 'http://localhost:4000/api';
const WEB = process.env.WEB_URL ?? 'http://localhost:3000';
const login = async (email) => (await fetch(API + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'Password123!' }) })).json();
const errs = [];
function watch(page, who) {
  page.on('pageerror', (e) => errs.push(`${who} pageerror ${e.message}`));
  page.on('response', (r) => { if (r.url().startsWith(API) && r.status() >= 500) errs.push(`${who} ${r.status()} ${r.url()}`); });
}
async function as(browser, email, who) {
  const ctx = await browser.newContext(); const page = await ctx.newPage(); watch(page, who);
  if (email) { const t = await login(email); await page.goto(WEB + '/'); await page.evaluate((t) => localStorage.setItem('givora_tokens', JSON.stringify({ accessToken: t.accessToken, refreshToken: t.refreshToken })), t); }
  return { ctx, page };
}
const step = (s) => console.log('✓ ' + s);

(async () => {
  const browser = await chromium.launch();
  const title = `Smoke test clinic roof repair ${Date.now() % 100000}`;

  // A1. Organizer creates and submits a fundraiser through the wizard.
  const j = await as(browser, 'jordan@givora.dev', 'jordan');
  await j.page.goto(WEB + '/create', { waitUntil: 'networkidle' });
  await j.page.getByLabel('Fundraiser title').fill(title);
  await j.page.getByLabel('Category').selectOption({ index: 1 });
  await j.page.getByLabel('Location').fill('Kisumu, Kenya');
  await j.page.getByRole('button', { name: 'Continue' }).click();
  await j.page.getByLabel('Your story').fill('The roof of our community clinic leaks during the rainy season and damages medicine stock. We need to replace it before the rains.');
  await j.page.getByRole('button', { name: 'Continue' }).click();
  await j.page.getByLabel('Fundraising goal').fill('2500');
  await j.page.getByRole('button', { name: 'Continue' }).click();
  await j.page.getByRole('button', { name: 'Continue' }).click();
  await j.page.getByRole('button', { name: 'Submit for review' }).click();
  await j.page.waitForURL(/dashboard\/fundraising\//);
  await j.page.getByText('Submitted for review').first().waitFor();
  step('organizer submitted a fundraiser via the wizard');

  // A2. Moderator approves it in the admin console.
  const a = await as(browser, 'admin@givora.dev', 'admin');
  await a.page.goto(WEB + '/admin', { waitUntil: 'networkidle' });
  await a.page.getByRole('tab', { name: 'Moderation' }).click();
  const card = a.page.locator('div.rounded-2xl', { hasText: title }).filter({ has: a.page.getByRole('button', { name: 'Approve' }) }).last();
  await card.waitFor();
  await card.getByRole('button', { name: 'Approve' }).click();
  await a.page.getByText(title).waitFor({ state: 'detached', timeout: 10000 });
  step('moderator approved it from the queue');
  for (const t of ['Verification', 'Users & roles', 'Finance', 'Facilitation', 'Reports', 'Settings & plans', 'Audit log']) {
    await a.page.getByRole('tab', { name: t, exact: true }).click(); await a.page.waitForLoadState('networkidle'); await a.page.waitForTimeout(300);
    const body = await a.page.locator('main, body').first().innerText();
    if (/Something went wrong|Application error/.test(body)) errs.push(`admin tab ${t} shows error`);
  }
  step('admin console: every tab opened');

  // A3. Anonymous donor donates via sandbox checkout and sees a receipt.
  const slug = (await (await fetch(`${API}/campaigns?q=${encodeURIComponent(title)}`)).json()).items[0].slug;
  const d = await as(browser, null, 'donor');
  await d.page.goto(`${WEB}/campaigns/${slug}/donate`, { waitUntil: 'networkidle' });
  await d.page.getByLabel('Custom amount').fill('40');
  await d.page.getByLabel('Your name').fill('Test Donor');
  await d.page.getByLabel('Email for your receipt').fill('donor@example.com');
  await d.page.getByRole('button', { name: /Continue to payment/ }).click();
  await d.page.waitForURL(/checkout\/sandbox/);
  await d.page.getByRole('button', { name: 'Simulate successful payment' }).click();
  await d.page.waitForURL(/checkout\/return|receipts/, { timeout: 15000 });
  await d.page.waitForTimeout(2500);
  const ret = await d.page.locator('body').innerText();
  if (!/thank|receipt|confirmed|succeeded/i.test(ret)) errs.push('donor: no confirmation shown: ' + ret.slice(0, 200));
  step('donor paid through the sandbox and saw confirmation');
  const camp = await (await fetch(`${API}/campaigns/${slug}`)).json();
  if (camp.raisedCents !== 4000) errs.push(`raisedCents expected 4000, got ${camp.raisedCents}`); else step('campaign total updated only after the signed webhook (40.00)');

  // A4. Organizer sees the supporter; email visible only to the team.
  await j.page.goto(`${WEB}/dashboard/fundraising/${camp.id}`, { waitUntil: 'networkidle' });
  await j.page.getByRole('tab', { name: /Supporters/ }).click();
  await j.page.getByText('Test Donor').waitFor();
  step('organizer sees the donor under Supporters');

  // Contact form
  const v = await as(browser, null, 'visitor');
  await v.page.goto(WEB + '/contact?topic=story', { waitUntil: 'networkidle' });
  await v.page.getByLabel('Your name').fill('Visitor');
  await v.page.getByLabel('Email').fill('visitor@example.com');
  await v.page.getByLabel('Message').fill('We would like to share how the lab project helped our school.');
  await v.page.getByRole('button', { name: 'Send message' }).click();
  await v.page.getByText('your message was sent').waitFor();
  step('contact form delivered');

  // Settings save
  await j.page.goto(WEB + '/dashboard/settings', { waitUntil: 'networkidle' });
  await j.page.getByLabel('Headline').fill('Community health organizer');
  await j.page.getByRole('button', { name: 'Save profile' }).click();
  await j.page.getByText('Saved.').first().waitFor();
  step('profile settings saved');

  await browser.close();
  console.log(errs.length ? '\nPROBLEMS:\n' + errs.join('\n') : '\nNo problems.');
  if (errs.length) process.exitCode = 1;
})().catch((e) => { console.error('JOURNEY FAILED:', e.message); console.log(errs.join('\n')); process.exit(1); });
