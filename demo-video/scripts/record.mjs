import { open, tap, drag, typeInto, scrollBy, switchUser, ready } from './lib.mjs';

const PHONE = { width: 390, height: 844, scale: 3 };
const only = process.argv.slice(2);
const want = (n) => only.length === 0 || only.includes(n);
const card = (page) => page.locator('article[aria-roledescription="swipe card"]').last();

/* 1. Swipe together: Sam and Jordan already liked the 2nd film; Alex skips one, then likes it -> It's a match! */
if (want('swipe')) {
  const r = await open(PHONE);
  const { page } = r;
  await ready(page, '/swipe');
  for (const who of ['Sam', 'Jordan']) {
    await switchUser(page, who);
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(500);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(500);
  }
  await switchUser(page, 'Alex');
  await ready(page, '/swipe');
  await r.start();
  await page.waitForTimeout(900);
  await drag(page, card(page), -260, { after: 1300 });
  await drag(page, card(page), 280, { after: 2600 });
  await r.stop('swipe-match');
  await r.browser.close();
}

/* 2. Family group: create a group and get its invite code, then swipe in it */
if (want('family')) {
  const r = await open(PHONE);
  const { page } = r;
  await ready(page, '/groups');
  const name = page.locator('#group-name');
  await name.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -140));
  await page.waitForTimeout(400);
  await r.start();
  await page.waitForTimeout(500);
  await typeInto(page, name, 'Weekend Family');
  await tap(page, page.getByRole('button', { name: 'Create group' }), { after: 2200 });
  await r.stop('family-group');
  await r.browser.close();
}

/* 3 + 4. Profile: edit bio, pin a favourite, save; then share the profile card */
if (want('profile')) {
  const r = await open(PHONE);
  const { page } = r;
  await ready(page, '/profile');
  // Off camera: pin three favourites so the card ends up with a full top 4 once La La Land is added on camera.
  await page.getByRole('button', { name: 'Edit profile' }).click();
  for (const [query, name] of [
    ['Mulholland Drive', /^Add Mulholland Drive \(2001\)/],
    ['The Virgin Suicides', /^Add The Virgin Suicides \((1999|2000)\)/],
    ['Call Me by Your Name', /^Add Call Me by Your Name \(2017\)/],
  ]) {
    await page.getByRole('button', { name: 'Add a favourite' }).first().click();
    await page.getByPlaceholder('Search for a film').fill(query);
    await page.getByRole('button', { name }).first().click();
    await page.waitForTimeout(500);
  }
  await page.getByRole('button', { name: 'Save changes' }).click();
  await ready(page, '/profile');
  await r.start();
  await page.waitForTimeout(500);
  await tap(page, page.getByRole('button', { name: 'Edit profile' }), { after: 700 });
  const bio = page.locator('#profile-bio');
  await bio.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await bio.fill('');
  await typeInto(page, bio, 'Rom-coms on Sundays. Horror after 9pm.', { delay: 55 });
  await tap(page, page.getByRole('button', { name: 'Add a favourite' }).first(), { after: 700 });
  await typeInto(page, page.getByPlaceholder('Search for a film'), 'La La Land', { after: 300 });
  // Let the result posters finish loading so the tap lands on a real poster, not a blank tile.
  await page.getByRole('button', { name: /^Add La La Land/ }).first().waitFor();
  await page.waitForFunction(() => {
    const imgs = [...document.querySelectorAll('[role=dialog] img')].slice(0, 3);
    return imgs.length > 0 && imgs.every((i) => i.complete && i.naturalWidth > 0);
  });
  await page.waitForTimeout(700);
  await tap(page, page.getByRole('button', { name: /^Add La La Land/ }).first(), { after: 900 });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await page.waitForTimeout(700);
  await tap(page, page.getByRole('button', { name: 'Save changes' }), { after: 1400 });
  await r.stop('profile-edit');

  await r.start();
  await page.waitForTimeout(400);
  await tap(page, page.getByRole('button', { name: 'Share profile' }), { after: 2600 });
  await r.stop('share-card', { tail: 0.8 });
  await r.browser.close();
}

/* 5. Desktop: search the full catalogue, open a film, post a review */
if (want('review')) {
  const r = await open({ width: 1440, height: 900, scale: 1.5 });
  const { page } = r;
  await ready(page, '/search');
  await r.start();
  await page.waitForTimeout(500);
  await typeInto(page, page.locator('#search'), 'Dune Part Two', { delay: 90, after: 300 });
  const poster = page.getByRole('button', { name: /^Dune: Part Two, 2024/ }).first();
  await poster.waitFor();
  await page.waitForTimeout(1400);
  await tap(page, poster, { after: 1500 });
  await tap(page, page.getByRole('button', { name: 'Write a review' }), { after: 600 });
  const stars = page.locator('[role=dialog] fieldset label');
  await tap(page, stars.nth(4), { after: 400 });
  await typeInto(page, page.getByPlaceholder('What did you think?'), 'The sandworm ride gave me chills. See it on the biggest screen you can.', { delay: 35 });
  await tap(page, page.getByRole('button', { name: 'Post review' }), { after: 2200 });
  await r.stop('review-desktop');
  await r.browser.close();
}
