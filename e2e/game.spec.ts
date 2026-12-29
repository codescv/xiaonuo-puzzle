import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = '/tmp/xiaonuo_e2e_shots';

test.describe('小诺拼拼宝 — iPad Landscape (1180x820) Full Interactive Flow', () => {
  test.use({ viewport: { width: 1180, height: 820 } });

  test('plays all 3 modes (Jigsaw + Word Theater, Object Silhouette, Word Train) and Sticker Album', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByTestId('home-world-stage')).toBeVisible();
    await expect(page.getByTestId('world-card-ice')).toBeVisible();
    await expect(page.getByTestId('world-card-bluey')).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_01_home.png` });

    // 1. Enter Ice Kingdom -> Jigsaw Mode
    await page.getByTestId('world-card-ice').click();
    await expect(page.getByTestId('jigsaw-level-grid')).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_02_ice_world.png` });

    await page.getByTestId('level-card-ice_castle').click();
    await expect(page.getByTestId('jigsaw-board')).toBeVisible();
    await expect(page.getByTestId('tray-piece-0')).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_03_jigsaw_playing.png` });

    // Drag all 4 pieces (2x2) cleanly onto their exact board centers!
    const boardBox = await page.getByTestId('jigsaw-board').boundingBox();
    expect(boardBox).not.toBeNull();
    const cellW = boardBox!.width / 2;
    const cellH = boardBox!.height / 2;

    for (let id = 0; id < 4; id += 1) {
      const row = Math.floor(id / 2);
      const col = id % 2;
      const piece = page.getByTestId(`tray-piece-${id}`);
      const pBox = await piece.boundingBox();
      expect(pBox).not.toBeNull();

      const startX = pBox!.x + pBox!.width / 2;
      const startY = pBox!.y + pBox!.height / 2;
      // Pointer handler lifts piece y by -22px, so aim clientY at targetY + 22
      const targetX = boardBox!.x + (col + 0.5) * cellW;
      const targetY = boardBox!.y + (row + 0.5) * cellH + 22;

      await page.mouse.move(startX, startY);
      await page.mouse.down();
      await page.mouse.move(targetX, targetY, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(120);
    }

    // Interactive Word Theater hotspots must appear upon completion!
    await expect(page.getByTestId('hotspot-snowman')).toBeVisible();
    await page.getByTestId('hotspot-snowman').click();
    await expect(page.getByTestId('word-banner')).toContainText('SNOWMAN');
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_04_jigsaw_theater.png` });

    // Regression check: clicking Next must mount a fresh unsolved puzzle (never auto-complete!)
    await page.getByTestId('next-level-btn').click();
    await expect(page.getByTestId('jigsaw-tray')).toBeVisible();
    await expect(page.getByTestId('tray-piece-0')).toBeVisible();
    await expect(page.getByTestId('next-level-btn')).toHaveCount(0);

    // 2. Switch to Bluey Sunny Backyard -> Object Silhouette Mode
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Home' }).click();
    await page.getByTestId('world-card-bluey').click();
    await page.getByTestId('mode-tab-objects').click();
    await expect(page.getByTestId('object-level-grid')).toBeVisible();
    await page.getByTestId('level-card-obj_bluey_party').click();
    await expect(page.getByTestId('object-board')).toBeVisible();
    await page.waitForTimeout(300);

    // Drag balloon into its silhouette
    const objBoardBox = await page.getByTestId('object-board').boundingBox();
    const balloonPiece = await page.getByTestId('object-piece-balloon').boundingBox();
    expect(objBoardBox && balloonPiece).toBeTruthy();
    await page.mouse.move(balloonPiece!.x + balloonPiece!.width / 2, balloonPiece!.y + balloonPiece!.height / 2);
    await page.mouse.down();
    await page.mouse.move(objBoardBox!.x + objBoardBox!.width * 0.66, objBoardBox!.y + objBoardBox!.height * 0.26 + 26, {
      steps: 10,
    });
    await page.mouse.up();
    await expect(page.getByTestId('object-word-banner')).toContainText('BALLOON');
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_05_objects_bluey.png` });

    // 3. Switch to Letter Word Train Mode (DOG)
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByTestId('mode-tab-train').click();
    await page.getByTestId('level-card-train_dog').click();
    await expect(page.getByTestId('word-train-stage')).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_06_train_start.png` });

    // Tap letters D, O, G (toddler tap-to-place shortcut!)
    for (const ch of ['D', 'O', 'G']) {
      await page.getByTestId(`letter-block-${ch}`).click();
      await page.waitForTimeout(120);
    }
    await expect(page.getByTestId('train-slot-0')).toContainText('D');
    await expect(page.getByTestId('train-slot-2')).toContainText('G');
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_07_train_complete.png` });

    // 4. Sticker Word Album
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Home' }).click();
    await page.getByTestId('open-album-btn').click();
    await expect(page.getByTestId('sticker-album-grid')).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_08_album.png` });

    expect(errors).toEqual([]);
  });
});

test.describe('小诺拼拼宝 — iPhone Portrait (390x844) Layout Check', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('adapts cleanly to portrait phone with zero horizontal overflow', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByTestId('home-world-stage')).toBeVisible();
    const overflowHome = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflowHome).toBe(false);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/phone_01_home.png` });

    await page.getByTestId('world-card-bluey').click();
    await page.getByTestId('level-card-bluey_balloon').click();
    await expect(page.getByTestId('jigsaw-board')).toBeVisible();
    await page.waitForTimeout(350);
    const overflowPlay = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflowPlay).toBe(false);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/phone_02_jigsaw.png` });

    expect(errors).toEqual([]);
  });
});
