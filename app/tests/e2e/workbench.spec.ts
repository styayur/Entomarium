import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { Atlas, Media } from '../../src/core/types';

async function corpus(page: Page) {
  const [a, m] = await Promise.all([page.request.get('./data/atlas.json'), page.request.get('./data/media.json')]);
  expect(a.ok()).toBeTruthy();
  expect(m.ok()).toBeTruthy();
  return { atlas: await a.json() as Atlas, media: await m.json() as Media[] };
}

test('a checked mark stays registered to the photo and opens its evidence', async ({ page }) => {
  const { atlas } = await corpus(page);
  const mark = atlas.hotspots[0];
  const trait = atlas.traits.find(t => t.id === mark.trait_id)!;
  await page.goto('./#/morphology?media=' + encodeURIComponent(mark.media_id));
  const stage = page.locator('.workbench .viewer-stage');
  const pin = stage.locator('.lens-pin').first();
  await expect(pin).toBeVisible();
  await expect(pin).toHaveAccessibleName(new RegExp('^1 · '));
  // Compare against the *visible*, potentially letterboxed image rectangle.
  const error = () => stage.evaluate((container, { x, y }) => {
    const frame = container.getBoundingClientRect();
    const img = container.querySelector('img')!;
    const pin = container.querySelector('.lens-pin')!.getBoundingClientRect();
    const fit = Math.min(frame.width / img.naturalWidth, frame.height / img.naturalHeight);
    const transform = new DOMMatrix(getComputedStyle(img).transform);
    const expected = new DOMPoint((x - .5) * fit * img.naturalWidth, (y - .5) * fit * img.naturalHeight).matrixTransform(transform);
    return Math.hypot(pin.x + pin.width / 2 - frame.x - frame.width / 2 - expected.x,
      pin.y + pin.height / 2 - frame.y - frame.height / 2 - expected.y);
  }, mark);
  await expect.poll(error).toBeLessThan(2);
  await pin.press('Enter');
  await expect(stage).toHaveAttribute('data-zoomed', 'true');
  await expect(stage.locator('img')).toHaveAttribute('src', /assets\/full\//);
  await expect.poll(error).toBeLessThan(2);
  await expect(page.locator('.wb-detail h4')).toContainText(trait.name.en);
  await expect(page.locator('.wb-detail .caveat')).toContainText(trait.limit.en);
  const params = new URLSearchParams(new URL(page.url()).hash.split('?')[1]);
  expect(params.get('trait')).toBe(trait.id);
  await page.locator('.wb-detail summary').click();
  await expect(page.locator('.wb-detail a').first()).toHaveAttribute('href', atlas.sources[trait.sources[0]].url);
  await page.locator('[data-a="marks"]').click();
  await expect(pin).toBeHidden();
  await stage.press('0');
  await expect(page.locator('.lens-level')).toHaveText('100%');
  await stage.press('=');
  await expect(page.locator('.lens-level')).toHaveText('140%');
  await page.locator('[data-a="marks"]').click();
  await stage.press('0');
  await expect(pin).toBeVisible();
  await expect.poll(error).toBeLessThan(2);
});

test('album switches credit and marks together, comparison preserves separate photos and zoom', async ({ page }) => {
  const { atlas, media } = await corpus(page);
  const first = media.find(m => m.species && media.some(n => n.species && n !== m && n.taxon_id === m.taxon_id))!;
  const next = media.find(m => m.species && m.taxon_id === first.taxon_id && m !== first)!;
  await page.goto('./#/morphology?media=' + encodeURIComponent(first.media_id));
  const pane = page.locator('.wb-pane').first();
  await pane.locator('.wb-shot').nth(1).click();
  await pane.locator('[data-a="full"]').click();
  await expect(pane.locator('.viewer-stage img')).toHaveAttribute('src', new RegExp(next.files.full_webp + '$'));
  await expect(pane.locator('.lens-pin')).toHaveCount(atlas.hotspots.filter(h => h.media_id === next.media_id).length);
  await pane.locator('.wb-credit summary').click();
  await expect(pane.locator('.wb-credit')).toContainText(next.attribution.credit_text || next.attribution.creator);
  await expect(pane.locator('.wb-credit a').first()).toHaveAttribute('href', next.source_page_url);
  await expect(pane.locator('.wb-credit a').last()).toHaveAttribute('href', next.license.url!);
  await expect(pane.locator('.wb-credit a').last()).toHaveAttribute('rel', /noopener/);
  const compare = page.locator('.wb-actions > button[aria-pressed]');
  await compare.click();
  const other = page.locator('.wb-pane').nth(1);
  await expect(other.locator('.wb-meta h3')).not.toHaveText(first.species);
  await other.locator('[data-a="in"]').click();
  await expect(other.locator('.lens-level')).toHaveText('140%');
  await expect(pane.locator('.lens-level')).toHaveText('100%');
  const second = await other.locator('.wb-meta h3').innerText();
  await page.reload();
  await expect(other.locator('.wb-meta h3')).toHaveText(second);
  await expect(pane.locator('.wb-meta h3')).toHaveText(first.species);
  await compare.click();
  await expect(page.locator('.wb-pane')).toHaveCount(1);
  await expect(pane.locator('.wb-key')).toHaveAttribute('href', '#/key?media=' + encodeURIComponent(next.media_id));
});

test('bilingual glossary handles misses and navigates only to a linked photo', async ({ page }) => {
  const { atlas } = await corpus(page);
  const mark = atlas.hotspots[0];
  const trait = atlas.traits.find(t => t.id === mark.trait_id)!;
  await page.goto('./#/morphology');
  await page.locator('.lang-seg [data-lang=en]').click();
  const open = page.getByRole('button', { name: 'Glossary', exact: true });
  await open.click();
  const dialog = page.getByRole('dialog');
  const input = dialog.getByRole('searchbox');
  await expect(input).toBeFocused();
  await input.fill('zz-unrecorded-structure-zz');
  await expect(dialog.locator('.wb-result')).toHaveCount(0);
  await expect(dialog.locator('.wb-entry')).toHaveText('No matching term.');
  await input.fill(trait.name['zh-CN']);
  await dialog.getByRole('button', { name: trait.name.en, exact: true }).first().click();
  await expect(dialog.locator('.wb-definition')).toContainText(trait.definition.en);
  await dialog.locator('.wb-examples button').first().click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('.viewer-stage')).toBeFocused();
  const params = new URLSearchParams(new URL(page.url()).hash.split('?')[1]);
  expect(params.get('media')).toBe(mark.media_id);
  expect(params.get('trait')).toBe(mark.trait_id);
  await open.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
});

test('an unmatched trait never creates an annotation, even on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { atlas, media } = await corpus(page);
  const plain = media.find(m => !atlas.hotspots.some(h => h.media_id === m.media_id))!;
  await page.goto('./#/morphology?' + new URLSearchParams({ media: plain.media_id, trait: atlas.traits[0].id }));
  await expect(page.locator('.wb-notice')).toBeVisible();
  await expect(page.locator('.lens-pin')).toHaveCount(0);
  await expect(page.locator('.wb-detail')).toContainText('No checked marks');
  await page.locator('.wb-actions > button[aria-pressed]').click();
  await expect(page.locator('.wb-pane')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('immature records stay outside the adult key and unresolved records do not form species albums', async ({ page }) => {
  const { media } = await corpus(page);
  const larva = media.find(m => m.life_stage === 'larva')!;
  const unresolved = media.find(m => !m.species)!;
  await page.goto('./#/morphology?' + new URLSearchParams({ media: larva.media_id, with: unresolved.media_id }));
  const juvenile = page.locator('.wb-pane').first();
  await expect(juvenile.locator('.wb-meta')).toContainText('larva');
  await expect(juvenile.locator('.wb-key')).toContainText('does not apply');
  await expect(juvenile.locator('.wb-key[href]')).toHaveCount(0);
  const other = page.locator('.wb-pane').nth(1);
  await expect(other.locator('.wb-meta')).toContainText('Species unresolved');
  await expect(other.locator('.wb-shot')).toHaveCount(0);
  await expect(other.locator('.viewer-stage img')).toHaveAttribute('alt', /.+/);
});
