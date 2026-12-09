// Opens every public, dashboard and admin page as several demo users and reports page errors and API 5xx responses.
// Needs a running API + web app with the demo seed, and Playwright. Run: node scripts/browser/smoke.js
const { chromium } = require('playwright');
const API = process.env.API_URL ?? 'http://localhost:4000/api';
const WEB = process.env.WEB_URL ?? 'http://localhost:3000';

async function j(path, token) {
  const r = await fetch(API + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  return r.json();
}
async function login(email) {
  const r = await fetch(API + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'Password123!' }) });
  return r.json();
}

const problems = [];
async function visit(page, url, label, expectText) {
  const errs = [];
  const onConsole = (m) => { if (m.type() === 'error' && !(label === '404' && m.text().includes('404'))) errs.push('console: ' + m.text().slice(0, 200)); };
  const onResp = (r) => { if (r.url().startsWith(API) && r.status() >= 400 && !(r.status() === 401 && r.url().includes('/auth/'))) errs.push(`api ${r.status()} ${r.request().method()} ${r.url().replace(API, '')}`); };
  const onPageErr = (e) => errs.push('pageerror: ' + e.message.slice(0, 200));
  page.on('console', onConsole); page.on('response', onResp); page.on('pageerror', onPageErr);
  await page.goto(WEB + url, { waitUntil: 'networkidle' }).catch((e) => errs.push('nav: ' + e.message));
  await page.waitForTimeout(300);
  const text = await page.locator('body').innerText().catch(() => '');
  if (/Something went wrong|Application error|Unhandled Runtime Error/i.test(text)) errs.push('error UI shown');
  if (expectText && !text.includes(expectText)) errs.push(`missing text "${expectText}"`);
  if (/\bundefined\b|\bNaN\b|\[object Object\]/.test(text)) errs.push('suspicious text: ' + (text.match(/.{0,40}(\bundefined\b|\bNaN\b|\[object Object\]).{0,40}/) || [''])[0].replace(/\n/g, ' '));
  page.off('console', onConsole); page.off('response', onResp); page.off('pageerror', onPageErr);
  const status = errs.length ? 'FAIL' : 'ok';
  console.log(`${status.padEnd(4)} ${label.padEnd(16)} ${url}${errs.length ? '\n     ' + errs.join('\n     ') : ''}`);
  if (errs.length) problems.push({ url, label, errs });
}

async function as(browser, email) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  if (email) {
    const t = await login(email);
    await page.goto(WEB + '/');
    await page.evaluate((t) => localStorage.setItem('givora_tokens', JSON.stringify({ accessToken: t.accessToken, refreshToken: t.refreshToken })), t);
    return { ctx, page, token: t.accessToken, user: t.user };
  }
  return { ctx, page };
}

(async () => {
  const browser = await chromium.launch();
  const camps = await j('/campaigns?pageSize=1');
  const inns = await j('/innovations?pageSize=1');
  const projs = await j('/projects?pageSize=1');
  const opps = await j('/opportunities?pageSize=1');
  const provs = await j('/providers?pageSize=1');
  const orgs = await j('/organizations?pageSize=1');
  const c = camps.items[0], i = inns.items[0], p = projs.items[0], o = opps.items[0], pr = provs.items[0], og = orgs.items[0];

  const anon = await as(browser);
  for (const [u, l, t] of [
    ['/', 'home', 'Big Ideas Need People'], ['/explore', 'explore'], ['/search?q=solar', 'search'], ['/fundraisers', 'fundraisers'],
    [`/campaigns/${c.slug}`, 'campaign', c.title], [`/campaigns/${c.slug}/donate`, 'donate'], ['/innovations', 'innovations'], [`/innovations/${i.slug}`, 'innovation', i.title],
    ['/projects', 'projects'], [`/projects/${p.slug}`, 'project', p.title], ['/opportunities', 'opportunities'], [`/opportunities/${o.slug}`, 'opportunity', o.title],
    ['/partners', 'partners'], ['/providers', 'providers'], [`/providers/${pr.slug}`, 'provider', pr.displayName], ['/organizations', 'orgs'], [`/organizations/${og.slug}`, 'org', og.name],
    [`/users/${c.organizer.id}`, 'user'], ['/how-it-works', 'how', 'How it works'], ['/about', 'about'], ['/contact', 'contact'], ['/contact?topic=story', 'contact story', 'consent'], ['/help', 'help', 'Trust & safety'],
    ['/pricing', 'pricing', 'Fundraising fees'], ['/start', 'start', 'What would you like to do?'], ['/auth', 'auth'], ['/auth?mode=register', 'register'], ['/no-such-page', '404', 'couldn’t find'],
    ['/faq', 'faq', 'The answers to your questions'], ['/impact', 'impact', 'Impact report'], ['/testimonials', 'testimonials', 'What members say'], ['/team', 'team', 'Our team'],
    ['/careers', 'careers', 'Open positions'], ['/brand', 'brand', 'Brand identity'], ['/membership', 'membership', 'Become a member'], ['/stories', 'stories', 'Stories'],
    ['/?hero=split', 'hero B', 'Big Ideas Need People'], ['/?hero=search', 'hero C', 'Big Ideas Need People'],
  ]) await visit(anon.page, u, l, t);
  await anon.ctx.close();

  const jordan = await as(browser, 'jordan@givora.dev');
  const myCamps = await j('/campaigns/mine', jordan.token);
  const myInns = await j('/innovations/mine', jordan.token);
  const myProjs = await j('/projects/mine', jordan.token);
  for (const [u, l] of [
    ['/dashboard', 'dash'], ['/dashboard/giving', 'giving'], ['/dashboard/fundraising', 'fundraising'], ...(myCamps[0] ? [[`/dashboard/fundraising/${myCamps[0].id}`, 'manage camp']] : []),
    ['/dashboard/innovations', 'ideas'], ...(myInns[0] ? [[`/dashboard/innovations/${myInns[0].id}`, 'manage idea']] : []),
    ['/dashboard/projects', 'projects'], ...(myProjs[0] ? [[`/dashboard/projects/${myProjs[0].id}`, 'manage proj']] : []),
    ['/dashboard/opportunities', 'opps'], ['/dashboard/partnerships', 'partnerships'], ['/dashboard/provider', 'provider'], ['/dashboard/organizations', 'orgs'],
    ['/dashboard/verification', 'verification'], ['/dashboard/settings', 'settings'], ['/messages', 'messages'], ['/notifications', 'notifications'],
    ['/create', 'create'], ['/innovations/new', 'new idea'], ['/projects/new', 'new project'], ['/partners/request', 'partner req'], ['/organizations/new', 'new org'], ['/admin', 'admin (denied)', 'Staff only'],
  ]) await visit(jordan.page, u, 'jordan ' + l);
  // Manage-fundraiser tabs
  if (myCamps[0]) {
    await jordan.page.goto(`${WEB}/dashboard/fundraising/${myCamps[0].id}`, { waitUntil: 'networkidle' });
    for (const t of ['Edit', 'Updates', 'Supporters', 'Finance']) {
      await jordan.page.getByRole('tab', { name: new RegExp(t) }).click().catch(async () => jordan.page.getByRole('button', { name: new RegExp(`^${t}`) }).click());
      await jordan.page.waitForTimeout(600);
    }
    console.log('ok   jordan camp tabs clicked');
  }
  await jordan.ctx.close();

  const ngo = await as(browser, 'ngo@givora.dev');
  const me = await j('/users/me', ngo.token);
  for (const [u, l] of [['/dashboard', 'dash'], ...(me.organizations[0] ? [[`/dashboard/organizations/${me.organizations[0].slug}`, 'manage org']] : []), ['/dashboard/opportunities?tab=published', 'published'], ['/opportunities/new', 'list opp']])
    await visit(ngo.page, u, 'ngo ' + l);
  const convs = await j('/conversations', ngo.token);
  if (convs[0]) await visit(ngo.page, `/messages/${convs[0].id}`, 'ngo conv');
  await ngo.ctx.close();

  const provider = await as(browser, 'devshop@givora.dev');
  for (const [u, l] of [['/dashboard/provider', 'provider'], ['/dashboard/partnerships', 'partnerships']]) await visit(provider.page, u, 'prov ' + l);
  const reqs = await j('/facilitation?pageSize=1');
  if (reqs.items?.[0]) await visit(provider.page, `/partners/requests/${reqs.items[0].id}`, 'prov request');
  const collabs = await j('/collaborations/mine', provider.token);
  if (collabs[0]) await visit(provider.page, `/collaborations/${collabs[0].id}`, 'prov collab');
  await provider.ctx.close();

  const admin = await as(browser, 'admin@givora.dev');
  await visit(admin.page, '/admin', 'admin', 'Platform operations');
  for (const t of ['Moderation', 'Verification', 'Users & roles', 'Finance', 'Facilitation', 'Reports', 'Settings & plans', 'Audit log']) {
    await visit(admin.page, `/admin#${t.toLowerCase().split(' ')[0]}`, 'admin ' + t);
  }
  await admin.ctx.close();
  await browser.close();
  console.log(`\n${problems.length} page(s) with problems`);
  if (problems.length) process.exitCode = 1;
})();
