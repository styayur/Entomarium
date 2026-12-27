import { test, expect } from '@playwright/test';

const current = 'med:777984524';
const study = (id: string) => './#/study?media=' + encodeURIComponent(current) + '&node=' + encodeURIComponent(id);

test('follow a real mark to its trait with keyboard and keep the original photo on return', async ({page}) => {
  await page.goto(study(current));
  const net = page.locator('[data-network]');
  await expect(net).toHaveAttribute('data-network', current);
  const mark = net.locator('[data-target="spot.777984524.club"]');
  await expect(mark).toHaveAttribute('data-relation','annotated_by');
  await expect(mark).toHaveAttribute('data-flow','out');
  await mark.press('Enter');
  await expect(net).toHaveAttribute('data-network','spot.777984524.club');
  await expect(net.locator('[data-target="med:777984524"]')).toHaveAttribute('data-flow','in');
  await net.locator('[data-target="trait:club"]').click();
  await expect(net.locator('.net-title')).toContainText('棒状触角');
  expect(new URLSearchParams(new URL(page.url()).hash.split('?')[1]).get('media')).toBe(current);
  await expect(net.locator('a[href="#/morphology?media=med%3A777984524&trait=club"]')).toBeVisible();
  const source = net.locator('.net-sources a').first();
  await expect(source).toHaveAttribute('href',/^https:\/\//);
  await expect(source).toHaveAttribute('rel','noopener noreferrer');
  await page.locator('[data-lang=en]').click();
  await expect(net.locator('.net-title')).toHaveText('Clubbed antenna');
  await page.reload();
  await expect(net.locator('.net-title')).toHaveText('Clubbed antenna');
  await page.goBack();
  await expect(net).toHaveAttribute('data-network','spot.777984524.club');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
});

test('search and page a licence with hundreds of inbound edges without rendering all of them', async ({page}) => {
  await page.goto(study('license:cc-by'));
  const net = page.locator('[data-network]');
  await expect(net.locator('.net-sources a')).toHaveAttribute('href','https://creativecommons.org/licenses/by/4.0/');
  const rows = net.locator('.net-links a');
  await expect(rows).toHaveCount(7);
  const first = await rows.first().getAttribute('data-target');
  await net.locator('.net-pager button').last().click();
  await expect(rows).toHaveCount(7);
  expect(await rows.first().getAttribute('data-target')).not.toBe(first);
  const input = net.locator('input[type=search]');
  await input.fill('no_such_node_111');
  await expect(rows).toHaveCount(0);
  await input.fill('inat:121237');
  await net.locator('select').selectOption('Taxon');
  await expect(rows).toHaveCount(1);
  await input.press('Enter');
  await expect(rows.first()).toBeFocused();
  await rows.first().press('Enter');
  await expect(net.locator('.net-title')).toHaveText('Blattella germanica');
  await expect(net.locator('a[href="#/tree?taxon=inat%3A121237"]')).toBeVisible();
  await expect(net.locator('a[href="#/ecology?taxon=inat%3A121237"]')).toBeVisible();
  await page.goBack();
  await expect(net.locator('input[type=search]')).toHaveValue('inat:121237');
});

test('reviewed exercise links respect the observation split and invalid IDs cannot select another node', async ({page}) => {
  await page.goto(study('learn:recognition:spot.777984524.club'));
  const net = page.locator('[data-network]');
  await expect(net.locator('.net-held')).toBeVisible();
  await expect(net.locator('a[href^="#/practice"]')).toHaveCount(0);
  await page.goto(study('learn:recognition:spot.777978839.thread'));
  await expect(net.locator('a[href^="#/practice"]')).toHaveAttribute('href','#/practice?media=med%3A777978839');
  await page.goto(study('fieldquiz:cycle-four'));
  await expect(net.locator('a[href^="#/ecology?game="]')).toHaveAttribute('href','#/ecology?game=life_cycle&item=cycle-four');
  await page.goto(study('unknown:removed'));
  await expect(net.getByRole('alert')).toBeVisible();
  await expect(net.locator('.net-title')).toHaveCount(0);
  await net.locator('a').click();
  await expect(net).toHaveAttribute('data-network',current);
});
