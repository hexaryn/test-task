import { expect, test } from '@playwright/test'

test('customer can browse, checkout, pay and view order', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Product catalog' })).toBeVisible()

  const firstAdd = page.getByRole('button', { name: 'Add to cart' }).first()
  await firstAdd.click()

  await page.getByRole('link', { name: 'Cart' }).click()
  await expect(page.getByRole('heading', { name: 'Cart' })).toBeVisible()
  await page.getByRole('link', { name: 'Proceed to checkout' }).click()

  await page.getByLabel('Customer email').fill('s.whitfield@meridian-demo.com')
  await page.getByRole('button', { name: 'Validate' }).click()
  await expect(page.getByText(/Found Sarah Whitfield/)).toBeVisible()

  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByRole('heading', { name: 'Order detail' })).toBeVisible()
  await expect(page.getByText('payment: pending')).toBeVisible()

  await page.getByRole('button', { name: 'Simulate payment success' }).click()
  await expect(page.getByText('payment: paid')).toBeVisible({ timeout: 15_000 })
  await expect(
    page.getByText('Payment succeeded. Confirmation email is processed asynchronously.'),
  ).toBeVisible()
})
