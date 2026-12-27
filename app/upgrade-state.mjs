// Exercise the previous site's own controls before the new worker takes over.
import assert from 'node:assert/strict';

export function savedState(page) {
  return page.evaluate(()=>Object.fromEntries(['progress','favorites','learning','sessions']
    .map(k=>[k,JSON.parse(localStorage.getItem('ema.'+k)||'null')])));
}

export async function verifyPreserved(page,stored){
  const current=await savedState(page);
  // Each freshly rendered home question can record an additional viewed specimen.
  for(const key of ['mediaIds','observationIds']){
    const seen=new Set(current.learning[key]);
    assert(stored.learning[key].every(id=>seen.has(id)),key+' lost during upgrade');
    current.learning[key]=stored.learning[key];
  }
  assert.deepEqual(current,stored);
}

export async function populatePrevious(page,url) {
  await page.locator('.chip--fav').first().click();
  await page.goto(url+'#/practice?kind=custom');
  await page.locator('[data-lang=en]').click();
  await page.getByRole('button',{name:'Clear',exact:true}).click();
  await page.locator('.scope input[type=search]').fill('Vanessa cardui');
  await page.locator('[data-taxon="inat:48548"]').check();
  await page.selectOption('[name=topic]','taxonomy');
  await page.selectOption('[name=rank]','family');
  await page.selectOption('[name=format]','typed');
  await page.getByPlaceholder('Preset name').fill('Migration check');
  await page.getByText('Save preset').click();
  await page.locator('.session-start').click();
  await page.locator('.learn-options input').fill('Nymphalidae');
  await page.locator('.learn-options button').click();
  await page.locator('.learn-feedback').waitFor();
  await page.locator('.learn-next').click();
  await page.goto(url+'#/home');
  await page.locator('.quizcard').waitFor();
  const values=await savedState(page);
  assert.equal(values.favorites.length,1);
  assert.equal(values.sessions.saved[0].name,'Migration check');
  assert(values.sessions.history.length);
  assert(Object.keys(values.learning.cards).length);
  return values;
}
