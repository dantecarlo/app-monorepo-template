import { type BrowserContext, expect, test } from '@playwright/test'

test('no horizontal overflow and interactive controls within viewport', async ({
  page
}) => {
  // Disable JS to measure the SSR-rendered layout before client hydration.
  // The responsive assertions target CSS layout correctness, not client behavior.
  const context: BrowserContext = page.context()
  await context.route('**/*.js', (route) => route.abort())

  await page.goto('/')
  await page.waitForLoadState('domcontentloaded')

  const tolerance = 1

  const viewport = page.viewportSize()
  if (!viewport) throw new Error('viewport is null')
  const viewportWidth = viewport.width

  const overflowResult = await page.evaluate(() => {
    const clientWidth = document.documentElement.clientWidth
    const docScrollWidth = document.documentElement.scrollWidth
    const bodyScrollWidth = document.body.scrollWidth
    return { clientWidth, docScrollWidth, bodyScrollWidth }
  })

  expect(
    overflowResult.docScrollWidth,
    `document.documentElement.scrollWidth (${overflowResult.docScrollWidth}) exceeds clientWidth (${overflowResult.clientWidth}) at viewport ${viewportWidth}px`
  ).toBeLessThanOrEqual(overflowResult.clientWidth + tolerance)

  expect(
    overflowResult.bodyScrollWidth,
    `document.body.scrollWidth (${overflowResult.bodyScrollWidth}) exceeds clientWidth (${overflowResult.clientWidth}) at viewport ${viewportWidth}px`
  ).toBeLessThanOrEqual(overflowResult.clientWidth + tolerance)

  const outOfBoundsControls = await page.evaluate(
    ({ tol }) => {
      const clientWidth = document.documentElement.clientWidth
      const controls = Array.from(
        document.querySelectorAll<HTMLElement>(
          '[role="button"], button, a[href]'
        )
      )

      return controls
        .filter(
          (el) =>
            !['fixed', 'sticky'].includes(
              window.getComputedStyle(el).position
            )
        )
        .map((el) => ({ el, rect: el.getBoundingClientRect() }))
        .filter(({ rect }) => rect.width !== 0 || rect.height !== 0)
        .filter(
          ({ rect }) => rect.right > clientWidth + tol || rect.left < -tol
        )
        .map(
          ({ el, rect }) =>
            `${el.tagName.toLowerCase()}[${el.getAttribute('role') ?? ''}] "${el.textContent?.trim().slice(0, 40)}" rect=(left:${rect.left.toFixed(1)},right:${rect.right.toFixed(1)}) clientWidth=${clientWidth}`
        )
    },
    { tol: tolerance }
  )

  expect(
    outOfBoundsControls,
    `Interactive controls outside viewport at width ${viewportWidth}px`
  ).toHaveLength(0)

  const mainVisible = await page.evaluate(() => {
    const main = document.querySelector('main')
    if (!main) return { exists: false, width: 0, height: 0 }
    const rect = main.getBoundingClientRect()
    return { exists: true, width: rect.width, height: rect.height }
  })

  expect(
    mainVisible.exists,
    '<main> landmark must exist in SSR output'
  ).toBe(true)
  expect(
    mainVisible.width,
    '<main> must have non-zero width'
  ).toBeGreaterThan(0)
  expect(
    mainVisible.height,
    '<main> must have non-zero height'
  ).toBeGreaterThan(0)
})
