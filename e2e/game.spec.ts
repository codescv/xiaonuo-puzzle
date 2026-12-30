import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = '/tmp/xiaonuo_e2e_v03_shots';

test.describe('小诺拼拼宝 v0.3.0 — iPad Landscape (1180x820) Full Flow', () => {
  test.use({ viewport: { width: 1180, height: 820 } });

  test('plays unified 2D Jigsaw + Milestone + Theater, Object Mode, Word Train, Settings Update, and Add Custom Word', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByTestId('home-world-stage')).toBeVisible();
    await expect(page.getByTestId('open-settings-btn')).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_01_home_2d.png` });

    // 1. Open Settings via gear button -> solve math gate -> verify In-App Update Card
    await page.getByTestId('open-settings-btn').click();
    await expect(page.getByTestId('parent-gate-modal')).toBeVisible();
    const eqText = await page.getByTestId('parent-gate-modal').innerText();
    const m = eqText.match(/(\d+)\s*\+\s*(\d+)\s*=/);
    expect(m).not.toBeNull();
    const ans = Number(m![1]) + Number(m![2]);
    await page.getByTestId(`gate-ans-${ans}`).click();
    await expect(page.getByTestId('settings-update-card')).toBeVisible();
    await page.getByTestId('check-update-btn').click();
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_02_settings_update.png` });
    await page.getByTestId('close-parent-modal').click();

    // 2. Enter unified 2D Ice Kingdom -> Jigsaw Mode
    await page.getByTestId('world-card-ice').click();
    await expect(page.getByTestId('jigsaw-level-grid')).toBeVisible();
    await page.getByTestId('level-card-ice_castle').click();
    await expect(page.getByTestId('jigsaw-board')).toBeVisible();
    await page.waitForTimeout(350);

    const boardBox = await page.getByTestId('jigsaw-board').boundingBox();
    expect(boardBox).not.toBeNull();
    const cellW = boardBox!.width / 2;
    const cellH = boardBox!.height / 2;
    for (let id = 0; id < 4; id += 1) {
      const row = Math.floor(id / 2);
      const col = id % 2;
      const pBox = await page.getByTestId(`tray-piece-${id}`).boundingBox();
      expect(pBox).not.toBeNull();
      await page.mouse.move(pBox!.x + pBox!.width / 2, pBox!.y + pBox!.height / 2);
      await page.mouse.down();
      await page.mouse.move(boardBox!.x + (col + 0.5) * cellW, boardBox!.y + (row + 0.5) * cellH + 22, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(100);
    }

    // Duolingo-inspired Milestone Modal appears on completion!
    await expect(page.getByTestId('milestone-modal')).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_03_duo_milestone.png` });
    await page.getByTestId('milestone-cta-btn').click();
    await expect(page.getByTestId('milestone-modal')).toHaveCount(0);

    await expect(page.getByTestId('hotspot-snowman')).toBeVisible();
    await page.getByTestId('hotspot-snowman').click();
    await expect(page.getByTestId('word-banner')).toContainText('SNOWMAN');
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_04_jigsaw_theater_2d.png` });

    // 3. Ice Palace Hall 2D Object Mode (Crown on pink velvet cushion)
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByTestId('mode-tab-objects').click();
    await page.getByTestId('level-card-obj_ice_palace').click();
    await expect(page.getByTestId('object-board')).toBeVisible();
    await page.waitForTimeout(250);
    const iceObjBoard = await page.getByTestId('object-board').boundingBox();
    const crownPiece = await page.getByTestId('object-piece-crown').boundingBox();
    await page.mouse.move(crownPiece!.x + crownPiece!.width / 2, crownPiece!.y + crownPiece!.height / 2);
    await page.mouse.down();
    await page.mouse.move(iceObjBoard!.x + iceObjBoard!.width * 0.23, iceObjBoard!.y + iceObjBoard!.height * 0.5 + 26, {
      steps: 10,
    });
    await page.mouse.up();
    await expect(page.getByTestId('object-word-banner')).toContainText('CROWN');
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_05_objects_ice_2d.png` });

    // 4. Sticker Album -> Add Custom Word "PANDA" -> verify in Album & Word Train!
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Home' }).click();
    await page.getByTestId('open-album-btn').click();
    await expect(page.getByTestId('sticker-album-grid')).toBeVisible();
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_06_album_2d.png` });

    await page.getByTestId('album-add-word-btn').click();
    await expect(page.getByTestId('add-word-modal')).toBeVisible();
    await page.getByTestId('custom-icon-bunny').click();
    await expect(page.getByTestId('custom-word-input')).toHaveValue('BUNNY');
    await expect(page.getByTestId('custom-phrase-input')).toHaveValue('A soft fluffy bunny!');
    await page.getByTestId('custom-icon-butterfly').click();
    await expect(page.getByTestId('custom-word-input')).toHaveValue('BUTTERFLY');
    await expect(page.getByTestId('custom-phrase-input')).toHaveValue('A pretty butterfly!');
    await page.getByTestId('custom-icon-panda').click();
    await expect(page.getByTestId('custom-word-input')).toHaveValue('PANDA');
    await expect(page.getByTestId('custom-phrase-input')).toHaveValue('A cute little panda!');
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_07_add_word_modal.png` });
    await page.getByTestId('save-custom-word-btn').click();
    await expect(page.getByTestId('custom-word-row-PANDA')).toBeVisible();
    await page.getByTestId('close-add-word-modal').click();

    await expect(page.getByTestId('sticker-card-PANDA')).toBeVisible();

    // Open Sunny Backyard -> Word Train -> verify PANDA custom word is playable!
    await page.getByRole('button', { name: 'Home' }).click();
    await page.getByTestId('world-card-bluey').click();
    await page.getByTestId('mode-tab-train').click();
    const pandaCard = page.locator('[data-testid^="level-card-train_custom_panda"]');
    await expect(pandaCard).toBeVisible();
    await pandaCard.click();
    await expect(page.getByTestId('word-train-stage')).toBeVisible();
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_08_train_custom_panda.png` });

    expect(errors).toEqual([]);
  });
});

test.describe('小诺拼拼宝 v0.3.0 — iPhone 15 Pro Max Portrait (430x932)', () => {
  test.use({ viewport: { width: 430, height: 932 } });

  test('unified 2D Home, Album, Duolingo Milestone, and zero overflow', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByTestId('home-world-stage')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/iphone15pm_01_home_2d.png` });

    await page.getByTestId('open-album-btn').click();
    await expect(page.getByTestId('sticker-album-grid')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/iphone15pm_02_album_2d.png` });

    expect(errors).toEqual([]);
  });
});
