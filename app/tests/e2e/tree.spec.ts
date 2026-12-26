import { expect, test, type Page } from '@playwright/test';
import type { Media, Taxonomy } from '../../src/core/types';

async function taxonomy(page: Page) {
  const response = await page.request.get('./data/taxonomy.json');
  expect(response.ok()).toBeTruthy();
  return await response.json() as Taxonomy;
}

const treeURL = (id: string) => './#/tree?taxon=' + encodeURIComponent(id);
const row = (page: Page, id: string) => page.locator(`.tree-row[data-id="${id}"]`);

test('keyboard opens, traverses and folds branches with a single tab stop', async ({ page }) => {
  const { nodes } = await taxonomy(page);
  const root = nodes.find(n => !n.parent)!;
  const order = nodes.find(n => n.rank === 'order' && n.name === 'Hymenoptera')!;
  await page.goto('./#/tree');
  const tree = page.getByRole('tree');
  await expect(tree.getByRole('treeitem')).toHaveCount(1 + nodes.filter(n => n.parent === root.id).length);
  const branch = row(page, order.id);
  await branch.focus();
  await branch.press('ArrowRight');
  await expect(branch).toHaveAttribute('aria-expanded', 'true');
  await expect(branch).toBeFocused();
  await branch.press('ArrowRight');
  const focus = tree.locator(':focus');
  await expect(focus).toHaveAttribute('aria-level', '3');
  const childId = await focus.getAttribute('data-id');
  const family = nodes.find(n => n.id === childId)!;
  expect(family.parent).toBe(order.id);
  await focus.press('Enter');
  await expect(page.locator('#tree-name')).toHaveText(family.name);
  await expect(page).toHaveURL(new RegExp('taxon=' + encodeURIComponent(family.id) + '$'));
  await row(page, family.id).press('ArrowLeft');
  if (await row(page, family.id).evaluate(el => document.activeElement === el)) {
    await row(page, family.id).press('ArrowLeft');
  }
  await expect(branch).toBeFocused();
  await branch.press('ArrowLeft');
  await expect(branch).toHaveAttribute('aria-expanded', 'false');
  await expect(row(page, family.id)).toHaveCount(0);
  await page.locator('.tree-locate').click();
  await expect(row(page, family.id)).toBeFocused();
  await expect(tree.locator('[tabindex="0"]')).toHaveCount(1);
  await row(page, family.id).press('Home');
  await expect(row(page, root.id)).toBeFocused();
  await row(page, root.id).press('ArrowLeft');
  await expect(tree.getByRole('treeitem')).toHaveCount(1);
});

test('multilingual lookup, ranks, recorded synonyms and named sources survive language changes', async ({ page }) => {
  const ds = await taxonomy(page);
  const bee = ds.nodes.find(n => n.name === 'Apis mellifera' && n.rank === 'species')!;
  const named = ds.nodes.find(n => n.synonyms.length && n.authority && n.status === 'aligned')!;
  await page.goto('./#/tree');
  const input = page.locator('.tree-search');
  await page.locator('.tree-rank').selectOption('species');
  await expect(page.getByRole('option').and(page.locator('.tree-row'))).toHaveCount(ds.nodes.filter(n => n.rank === 'species').length);
  for (const key of ['西方蜜蜂', 'western honey bee', '  APIS   Mellifera  ']) {
    await input.fill(key);
    await expect(row(page, bee.id)).toBeVisible();
  }
  await input.press('Enter');
  await expect(page.locator('#tree-name')).toHaveText(bee.name);
  await expect(page.locator('.tree-citation').first()).toContainText('西方蜜蜂');
  await page.locator('.lang-seg [data-lang="en"]').click();
  await expect(page.locator('.tree-rank')).toHaveValue('species');
  await expect(input).toHaveValue('  APIS   Mellifera  ');
  await expect(page.locator('#tree-name')).toHaveText(bee.name);
  await input.fill(named.synonyms[0]);
  await expect(row(page, named.id)).toContainText(named.synonyms[0]);
  await row(page, named.id).click();
  await expect(page.locator('.tree-names')).toContainText(named.accepted!);
  await expect(page.locator('.tree-synonyms')).toContainText(named.synonyms[0]);
  await expect(page.locator('.tree-ref').first()).toHaveAttribute('href', named.reference!);
  await page.locator('.tree-source summary').click();
  await expect(page.locator('.tree-source')).toContainText(ds.source.release);
  await expect(page.locator('.tree-source a').last()).toHaveAttribute('href', ds.source.license);
  await input.fill('zzzz-no-such-name');
  await expect(page.locator('.tree-index .tree-empty')).toBeVisible();
  await input.press('Escape');
  await expect(page.getByRole('tree')).toBeVisible();
  await input.fill('Phasmida');
  await expect(page.locator('.tree-row').first()).toContainText('Phasmatodea');
});

test('species and a same-named complex retain independent galleries and paths', async ({ page }) => {
  const { nodes } = await taxonomy(page);
  const complex = nodes.find(n => n.rank === 'complex' && n.count)!;
  const species = nodes.find(n => n.rank === 'species' && n.name === complex.name)!;
  const media = await (await page.request.get('./data/media.json')).json() as Media[];
  await page.goto(treeURL(complex.id));
  await expect(page.locator('.tree-kind')).toContainText('Complex');
  const shot = page.locator('.tree-shot').first();
  const photo = media.find(m => m.taxon_id === complex.id)!;
  await expect(shot).toHaveAttribute('href', '#/morphology?media=' + encodeURIComponent(photo.media_id));
  await page.locator('.tree-search').fill(species.name);
  await row(page, species.id).click();
  await expect(page.locator('.tree-kind')).toContainText('Species');
  await expect(shot).not.toHaveAttribute('href', '#/morphology?media=' + encodeURIComponent(photo.media_id));
  await page.locator('.tree-locate').click();
  await expect(row(page, species.id)).toHaveAttribute('aria-selected', 'true');
  const parent = nodes.find(n => n.id === species.parent)!;
  await page.locator('.tree-path a').last().click();
  await expect(page.locator('#tree-name')).toHaveText(parent.name);
  await expect(row(page, parent.id)).toHaveAttribute('aria-selected', 'true');
});

test('a specimen returns to its indexed source taxon, retaining an order-level family link', async ({ page }) => {
  const { nodes, families } = await taxonomy(page);
  const order = nodes.find(n => n.name === families[0].order && n.rank === 'order')!;
  const media = await (await page.request.get('./data/media.json')).json() as Media[];
  await page.goto(treeURL(order.id));
  await expect(page.locator('.tree-family')).toHaveAttribute('href', '#/family?order=' + encodeURIComponent(order.name));
  const first = page.locator('.tree-shot').first();
  const id = new URLSearchParams((await first.getAttribute('href'))!.split('?')[1]).get('media');
  const photo = media.find(m => m.media_id === id)!;
  expect(photo.order).toBe(order.name);
  await page.locator('.tree-credit summary').click();
  await expect(page.locator('.tree-credit')).toContainText(photo.attribution.credit_text || photo.attribution.creator);
  await first.click();
  const pane = page.locator('.wb-pane').first();
  await pane.locator('[data-a="full"]').click();
  await expect(pane.locator('.viewer-stage img')).toHaveAttribute('src', new RegExp(photo.files.full_webp + '$'));
  await pane.locator('.wb-tree').click();
  await expect(row(page, photo.taxon_id)).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.tree-morph')).toHaveAttribute('href', /#\/morphology\?trait=.+/);
  await page.locator('.tree-family').click();
  await expect(page).toHaveURL(new RegExp('#/family\\?order=' + order.name + '$'));
});

test('narrow screens expose disputes without borrowing another species photo', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { nodes } = await taxonomy(page);
  const conflict = nodes.find(n => n.status === 'conflicting')!;
  const empty = nodes.find(n => n.rank === 'species' && n.count === 0)!;
  await page.goto(treeURL('inat:0'));
  await expect(page.locator('.tree-warning')).toBeVisible();
  await page.locator('.tree-status').selectOption('conflicting');
  await expect(page.locator('.tree-row')).toHaveCount(nodes.filter(n => n.status === 'conflicting').length);
  await row(page, conflict.id).click();
  await expect(page.locator('.tree-evidence')).toContainText('Taxonomic conflict');
  await page.locator('.lang-seg [data-lang="zh-CN"]').click();
  await expect(page.locator('.tree-evidence')).toContainText('分类有争议');
  await expect(page.locator('.tree-evidence')).not.toContainText('Taxonomic conflict');
  await page.goto(treeURL(empty.id));
  await expect(page.locator('.tree-gallery .tree-empty')).toBeVisible();
  await expect(page.locator('.tree-shot')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});
