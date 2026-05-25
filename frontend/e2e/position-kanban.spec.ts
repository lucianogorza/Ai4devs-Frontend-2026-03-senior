import { test, expect } from '@playwright/test';

// Requiere: backend en :3010 y frontend en :3000 arrancados antes de ejecutar.
// cd backend && npm run dev
// cd frontend && npm start

test.describe('Listado de posiciones — /positions', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/positions');
  });

  test('muestra las tarjetas de posición con el botón "Ver proceso"', async ({ page }) => {
    await expect(page.locator('.card')).toHaveCount(3);
    await expect(page.locator('button:has-text("Ver proceso")')).toHaveCount(3);
  });

  test('el botón "Ver proceso" navega a /positions/:id', async ({ page }) => {
    await page.locator('button:has-text("Ver proceso")').first().click();
    await expect(page).toHaveURL(/\/positions\/\d+/);
  });
});

test.describe('Vista Kanban — /positions/:id', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/positions/1');
    // Esperar a que carguen los datos (spinner desaparece o columnas aparecen)
    await expect(page.locator('h2')).not.toBeEmpty({ timeout: 10000 });
  });

  test('muestra el título de la posición en la cabecera', async ({ page }) => {
    const heading = page.locator('h2');
    await expect(heading).toBeVisible();
    await expect(heading).not.toBeEmpty();
  });

  test('muestra el botón de volver con aria-label', async ({ page }) => {
    const backBtn = page.locator('button[aria-label*="Volver"]');
    await expect(backBtn).toBeVisible();
  });

  test('el botón de volver navega a /positions', async ({ page }) => {
    await page.locator('button[aria-label*="Volver"]').click();
    await expect(page).toHaveURL('/positions');
  });

  test('renderiza una columna por cada fase del proceso', async ({ page }) => {
    const columns = page.locator('.bg-light.rounded');
    await expect(columns).toHaveCount(3); // Initial Screening, Technical Interview, Manager Interview
  });

  test('las columnas muestran los nombres de las fases ordenados', async ({ page }) => {
    const headers = page.locator('.bg-light.rounded h6');
    await expect(headers.nth(0)).toHaveText('Initial Screening');
    await expect(headers.nth(1)).toHaveText('Technical Interview');
    await expect(headers.nth(2)).toHaveText('Manager Interview');
  });

  test('los candidatos aparecen en la columna correcta según su fase', async ({ page }) => {
    // Carlos García → Initial Screening
    const initialCol = page.locator('.bg-light.rounded').nth(0);
    await expect(initialCol.locator('.card')).toHaveCount(1);
    await expect(initialCol.locator('.card')).toContainText('Carlos García');

    // Jane Smith y John Doe → Technical Interview
    const techCol = page.locator('.bg-light.rounded').nth(1);
    await expect(techCol.locator('.card')).toHaveCount(2);
    await expect(techCol.locator('.card').nth(0)).toContainText('Jane Smith');
    await expect(techCol.locator('.card').nth(1)).toContainText('John Doe');

    // Manager Interview → vacía
    const managerCol = page.locator('.bg-light.rounded').nth(2);
    await expect(managerCol.locator('.card')).toHaveCount(0);
  });

  test('muestra círculos de puntuación según averageScore', async ({ page }) => {
    const techCol = page.locator('.bg-light.rounded').nth(1);

    // Jane Smith: averageScore 4 → 4 círculos
    const janeCard = techCol.locator('.card').nth(0);
    await expect(janeCard.locator('span[aria-label*="Puntuación: 4"]')).toBeVisible();

    // John Doe: averageScore 5 → 5 círculos
    const johnCard = techCol.locator('.card').nth(1);
    await expect(johnCard.locator('span[aria-label*="Puntuación: 5"]')).toBeVisible();
  });

  test('muestra "Sin puntuación" cuando averageScore es 0', async ({ page }) => {
    const initialCol = page.locator('.bg-light.rounded').nth(0);
    const garciaCard = initialCol.locator('.card').nth(0);
    await expect(garciaCard).toContainText('Sin puntuación');
  });
});

test.describe('Estado de error — /positions/:id inexistente', () => {
  test('muestra mensaje de error y enlace de vuelta', async ({ page }) => {
    await page.goto('/positions/9999');
    await expect(page.locator('.text-danger')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('button[aria-label*="Volver"], .btn-link')).toBeVisible();
  });
});

test.describe('Responsive — vista móvil', () => {
  test('las columnas se apilan verticalmente en viewport <768px', async ({ page }) => {
    // Forzar viewport móvil independientemente del proyecto Playwright
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/positions/1');
    await expect(page.locator('h2')).not.toBeEmpty({ timeout: 10000 });

    const columns = page.locator('.bg-light.rounded');
    await expect(columns).toHaveCount(3);

    const firstBox = await columns.nth(0).boundingBox();
    const secondBox = await columns.nth(1).boundingBox();

    // En móvil las columnas se apilan: la segunda empieza más abajo que donde termina la primera
    if (firstBox && secondBox) {
      expect(secondBox.y).toBeGreaterThan(firstBox.y + firstBox.height - 10);
    }
  });
});
