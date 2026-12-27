import { expect, test } from '@playwright/test';

test('field exercises cite an exact habitat and preserve the choice across language changes', async ({ page }) => {
  await page.goto('./#/ecology?game=habitat&item=habitat-tree');
  const game = page.locator('.field-game');
  const options = game.locator('.field-options button');
  await expect(game.locator('[data-exercise="habitat-tree"]')).toBeVisible();
  await expect(options).toHaveCount(3);
  const order = () => options.evaluateAll(buttons => buttons.map(b => b.getAttribute('data-option')));
  const initial = await order();
  await expect(game.locator('.field-feedback')).toBeEmpty();
  await game.locator('[data-option="sand"]').press('Enter');
  await expect(game.locator('[data-correct]')).toHaveAttribute('data-correct', 'false');
  await expect(game.locator('.learn-correct')).toHaveText(/有积水的树洞/);
  await expect(game.locator('.field-feedback')).toBeFocused();
  await expect(game.locator('[data-option="tree"]')).toBeDisabled();
  await page.locator('.lang-seg [data-lang="en"]').click();
  await expect(game.locator('.learn-correct')).toHaveText('Water-filled tree holes');
  await expect(game.locator('.field-score')).toContainText('0 / 1');
  expect(await order()).toEqual(initial);
  await expect(game.locator('.field-evidence .sci')).toHaveText('Myathropa florea');
  await expect(game.locator('.field-evidence .caveat')).not.toBeEmpty();
  await game.locator('.field-references summary').click();
  const citation = game.locator('.field-references a').first();
  await expect(citation).toBeVisible();
  await expect(citation).toHaveAttribute('href', /^https:\/\//);
  await expect(citation).toHaveAttribute('rel', 'noopener noreferrer');
  await game.locator('.field-next').click();
  await expect(game.locator('[data-exercise]')).not.toHaveAttribute('data-exercise', 'habitat-tree');
  await expect(game.locator('.field-feedback')).toBeEmpty();
  await expect(game.locator('.field-options button').first()).toBeEnabled();
});

test('life-cycle ordering distinguishes complete and incomplete metamorphosis, including undo', async ({ page }) => {
  await page.goto('./#/ecology?game=life_cycle&item=cycle-four');
  const game = page.locator('.field-game');
  await game.locator('[data-option="pupa"]').click();
  await expect(game.locator('[data-correct]')).toHaveAttribute('data-correct', 'true');
  const stages = game.locator('.field-stage-options button');
  await expect(stages).toHaveCount(4);
  await game.locator('[data-stage="egg"]').click();
  await expect(game.locator('[data-stage="egg"]')).toBeDisabled();
  for (const id of ['larva', 'adult', 'pupa']) await game.locator('[data-stage="' + id + '"]').click();
  await expect(game.locator('.field-sequence')).toHaveAttribute('data-status', 'retry');
  for (let i = 0; i < 2; i++) await game.locator('.field-undo').click();
  for (const id of ['pupa', 'adult']) await game.locator('[data-stage="' + id + '"]').press('Enter');
  await expect(game.locator('.field-sequence')).toHaveAttribute('data-status', 'correct');
  await expect(game.locator('.field-score')).toContainText('1 / 1');
  await page.goto('./#/ecology?game=life_cycle&item=cycle-case');
  await expect(game.locator('[data-exercise="cycle-case"]')).toBeVisible();
  await game.locator('[data-option="nymph"]').click();
  await expect(stages).toHaveCount(3);
  await expect(game.locator('[data-stage="pupa"]')).toHaveCount(0);
  for (const id of ['egg', 'nymph', 'adult']) await game.locator('[data-stage="' + id + '"]').click();
  await expect(game.locator('.field-sequence')).toHaveAttribute('data-status', 'correct');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('only the curated case photo supplies a local mark and direct attribution', async ({ page }) => {
  await page.goto('./#/ecology?game=morphology_function&item=function-case');
  const game = page.locator('.field-game');
  const photo = game.locator('.field-photo');
  await expect(photo.locator('img')).toHaveAttribute('src', /med_777260432\.webp/);
  await expect(photo.locator('.lens-pin')).toHaveCount(1);
  await photo.locator('.lens-pin').click();
  await expect(photo.locator('.lens-pin')).toHaveAttribute('aria-pressed', 'true');
  await photo.locator('.wb-credit summary').click();
  await expect(photo.locator('.wb-credit a').last()).toHaveAttribute('href', /^https:\/\/creativecommons\.org\//);
  await game.locator('[data-option="eggs"]').click();
  await expect(game.locator('[data-correct]')).toHaveAttribute('data-correct', 'true');
  await expect(photo.locator('figcaption a')).toHaveAttribute('href', '#/morphology?media=med%3A777260432&trait=ootheca');
  await page.goto('./#/ecology?game=morphology_function&item=function-grasp');
  await expect(game.locator('[data-exercise="function-grasp"]')).toBeVisible();
  await expect(game.locator('.lens-pin')).toHaveCount(0);
  await expect(game.locator('.field-photo .muted')).toContainText('同种馆藏照片');
});

test('relationship round links both species and retries only missed questions', async ({ page }) => {
  await page.goto('./#/ecology?game=relationship&item=relation-two');
  const game = page.locator('.field-game');
  await game.locator('[data-option="aphid"]').click();
  const links = game.locator('.field-evidence a.sci');
  await expect(links).toHaveText(['Micromus tasmaniae', 'Eriosoma lanigerum']);
  await expect(links.last()).toHaveAttribute('href', '#/ecology?taxon=inat%3A360308');
  await expect(game.locator('.learn-correct')).toHaveAttribute('data-option', 'lacewing');
  const answers = new Map([
    ['relation-levels', 'switch'], ['relation-ladybirds', 'harmonia'], ['relation-eggs', 'egg'],
    ['relation-mimic', 'flight'], ['relation-wasp', 'larva'], ['relation-converge', 'aphid'],
  ]);
  const remaining = answers.size;
  for (let i = 0; i < remaining; ++i) {
    await game.locator('.field-next').click();
    const id = await game.locator('[data-exercise]').getAttribute('data-exercise') ?? '';
    expect(answers.has(id)).toBe(true);
    await game.locator('[data-option="' + answers.get(id) + '"]').click();
    await expect(game.locator('[data-correct]')).toHaveAttribute('data-correct', 'true');
    answers.delete(id);
  }
  await game.locator('.field-next').click();
  await expect(game.locator('.field-score')).toContainText('6 / 7');
  await game.locator('.field-retry').click();
  await expect(game.locator('[data-exercise="relation-two"]')).toBeVisible();
  await expect(game.locator('.field-heading')).toContainText('1 / 1');
  await game.locator('[data-option="lacewing"]').click();
  await expect(game.locator('.field-score')).toContainText('100%');
  await game.locator('.field-next').click();
  await expect(game.locator('.field-retry')).toHaveCount(0);
  await expect(game.locator('.field-restart')).toBeVisible();
});
