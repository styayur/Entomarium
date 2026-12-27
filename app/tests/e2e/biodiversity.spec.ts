import {test,expect} from '@playwright/test';

test('genus comparison stops at family and links to the inspected photograph',async({page})=>{
  await page.goto('./#/family?genus=Coccinellidae');
  await page.locator('.family-choice section').first().getByRole('button',{name:/Matches this form/}).click();
  await expect(page.locator('.family-outcome a')).toContainText('Harmonia axyridis');
  await page.locator('.family-choice + button').click();
  await expect(page.locator('.family-outcome')).toHaveText('Coccinellidae');
  await page.locator('.family-choice section').last().getByRole('button',{name:/Matches this form/}).click();
  await page.locator('.family-outcome a').click();
  await expect(page).toHaveURL(/study.*777824369/);
});
