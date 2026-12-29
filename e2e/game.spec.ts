import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = '/tmp/xiaonuo_e2e_v02_shots';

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

    // Drag all 4 pieces (2x2) cleanly onto their exact board centers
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
      const targetX = boardBox!.x + (col + 0.5) * cellW;
      const targetY = boardBox!.y + (row + 0.5) * cellH + 22;

      await page.mouse.move(startX, startY);
      await page.mouse.down();
      await page.mouse.move(targetX, targetY, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(120);
    }

    // Petite non-occluding hotspots appear and word banner renders outside artwork
    await expect(page.getByTestId('hotspot-snowman')).toBeVisible();
    const spotBox = await page.getByTestId('hotspot-snowman').boundingBox();
    expect(spotBox!.width).toBeLessThanOrEqual(44);
    await page.getByTestId('hotspot-snowman').click();
    await expect(page.getByTestId('word-banner')).toContainText('SNOWMAN');
    const bannerBox = await page.getByTestId('word-banner').boundingBox();
    expect(bannerBox!.x).toBeGreaterThanOrEqual(boardBox!.x + boardBox!.width - 2);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_04_jigsaw_theater.png` });

    // Regression check: clicking Next mounts a fresh unsolved puzzle
    await page.getByTestId('next-level-btn').click();
    await expect(page.getByTestId('jigsaw-tray')).toBeVisible();
    await expect(page.getByTestId('tray-piece-0')).toBeVisible();
    await expect(page.getByTestId('next-level-btn')).toHaveCount(0);

    // 2. Ice Palace Hall Object Mode — verify logical crown on velvet cushion & non-occluding banner
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByTestId('mode-tab-objects').click();
    await page.getByTestId('level-card-obj_ice_palace').click();
    await expect(page.getByTestId('object-board')).toBeVisible();
    await page.waitForTimeout(250);
    const iceObjBoard = await page.getByTestId('object-board').boundingBox();
    const crownPiece = await page.getByTestId('object-piece-crown').boundingBox();
    expect(iceObjBoard && crownPiece).toBeTruthy();
    await page.mouse.move(crownPiece!.x + crownPiece!.width / 2, crownPiece!.y + crownPiece!.height / 2);
    await page.mouse.down();
    await page.mouse.move(iceObjBoard!.x + iceObjBoard!.width * 0.145, iceObjBoard!.y + iceObjBoard!.height * 0.47 + 26, {
      steps: 10,
    });
    await page.mouse.up();
    await expect(page.getByTestId('object-word-banner')).toContainText('CROWN');
    const iceObjBanner = await page.getByTestId('object-word-banner').boundingBox();
    expect(iceObjBanner!.x).toBeGreaterThanOrEqual(iceObjBoard!.x + iceObjBoard!.width - 2);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_05_objects_ice.png` });

    // 3. Switch to Bluey Sunny Backyard -> Object Silhouette Mode (Balloon in open sky)
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Home' }).click();
    await page.getByTestId('world-card-bluey').click();
    await page.getByTestId('mode-tab-objects').click();
    await expect(page.getByTestId('object-level-grid')).toBeVisible();
    await page.getByTestId('level-card-obj_bluey_party').click();
    await expect(page.getByTestId('object-board')).toBeVisible();
    await page.waitForTimeout(300);

    const objBoardBox = await page.getByTestId('object-board').boundingBox();
    const balloonPiece = await page.getByTestId('object-piece-balloon').boundingBox();
    expect(objBoardBox && balloonPiece).toBeTruthy();
    await page.mouse.move(balloonPiece!.x + balloonPiece!.width / 2, balloonPiece!.y + balloonPiece!.height / 2);
    await page.mouse.down();
    await page.mouse.move(objBoardBox!.x + objBoardBox!.width * 0.74, objBoardBox!.y + objBoardBox!.height * 0.25 + 26, {
      steps: 10,
    });
    await page.mouse.up();
    await expect(page.getByTestId('object-word-banner')).toContainText('BALLOON');
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_06_objects_bluey.png` });

    // 4. Flat Vector Word Train Mode (DOG in Sunny Backyard)
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByTestId('mode-tab-train').click();
    await page.getByTestId('level-card-train_dog').click();
    await expect(page.getByTestId('word-train-stage')).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_07_train_bluey_start.png` });

    for (const ch of ['D', 'O', 'G']) {
      await page.getByTestId(`letter-block-${ch}`).click();
      await page.waitForTimeout(120);
    }
    await expect(page.getByTestId('train-slot-0')).toContainText('D');
    await expect(page.getByTestId('train-slot-2')).toContainText('G');
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_08_train_bluey_complete.png` });

    // 5. Sticker Word Album
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Home' }).click();
    await page.getByTestId('open-album-btn').click();
    await expect(page.getByTestId('sticker-album-grid')).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/ipad_09_album.png` });

    expect(errors).toEqual([]);
  });
});

test.describe('小诺拼拼宝 — iPhone 15 Pro Max Portrait (430x932) Adaptation & Zero-Occlusion Checks', () => {
  test.use({ viewport: { width: 430, height: 932 } });

  test('renders unclipped Tap-the-Stars words, petite stars, non-occluding Object banner, and Figure-1 Word Train', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByTestId('home-world-stage')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/iphone15pm_01_home.png` });

    // Complete Ice Castle 4-piece Jigsaw on iPhone 15 Pro Max portrait
    await page.getByTestId('world-card-ice').click();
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

    // Verify top-bar Next button fits completely inside 430px width
    const nextBtnBox = await page.getByTestId('next-level-btn').boundingBox();
    expect(nextBtnBox).not.toBeNull();
    expect(nextBtnBox!.x + nextBtnBox!.width).toBeLessThanOrEqual(430);

    // Verify all 4 stars are petite (<= 36px) and well-separated
    const spotIds = ['castle', 'snowman', 'star', 'snowflake'];
    const spotCenters: { x: number; y: number }[] = [];
    for (const sid of spotIds) {
      const box = await page.getByTestId(`hotspot-${sid}`).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeLessThanOrEqual(38);
      spotCenters.push({ x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 });
    }
    for (let i = 0; i < spotCenters.length; i += 1) {
      for (let j = i + 1; j < spotCenters.length; j += 1) {
        const dist = Math.hypot(spotCenters[i].x - spotCenters[j].x, spotCenters[i].y - spotCenters[j].y);
        expect(dist).toBeGreaterThanOrEqual(52);
      }
    }

    // Tap snowflake star -> verify word banner is OUTSIDE board and ALL 4 word buttons fit unclipped inside 932px
    await page.getByTestId('hotspot-snowflake').click();
    const bannerBox = await page.getByTestId('word-banner').boundingBox();
    expect(bannerBox).not.toBeNull();
    expect(bannerBox!.y).toBeGreaterThanOrEqual(boardBox!.y + boardBox!.height - 1);

    for (const sid of spotIds) {
      const btn = page.getByTestId(`theater-word-${sid}`);
      await expect(btn).toBeVisible();
      const b = await btn.boundingBox();
      expect(b).not.toBeNull();
      expect(b!.y + b!.height).toBeLessThanOrEqual(932);
      expect(b!.x + b!.width).toBeLessThanOrEqual(430);
    }
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/iphone15pm_02_jigsaw_theater.png` });

    // Check Object Mode on iPhone 15 Pro Max portrait (Ice Palace Hall)
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByTestId('mode-tab-objects').click();
    await page.getByTestId('level-card-obj_ice_palace').click();
    await expect(page.getByTestId('object-board')).toBeVisible();
    await page.waitForTimeout(250);
    const oBoard = await page.getByTestId('object-board').boundingBox();
    const crownBox = await page.getByTestId('object-piece-crown').boundingBox();
    await page.mouse.move(crownBox!.x + crownBox!.width / 2, crownBox!.y + crownBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(oBoard!.x + oBoard!.width * 0.145, oBoard!.y + oBoard!.height * 0.47 + 26, { steps: 10 });
    await page.mouse.up();
    const oBanner = await page.getByTestId('object-word-banner').boundingBox();
    expect(oBanner!.y).toBeGreaterThanOrEqual(oBoard!.y + oBoard!.height - 1);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/iphone15pm_03_objects_ice.png` });

    // Check Word Train on iPhone 15 Pro Max portrait (Ice Kingdom + Sunny Backyard)
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByTestId('mode-tab-train').click();
    await page.getByTestId('level-card-train_star').click();
    await expect(page.getByTestId('word-train-stage')).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/iphone15pm_04_train_ice.png` });

    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Home' }).click();
    await page.getByTestId('world-card-bluey').click();
    await page.getByTestId('mode-tab-train').click();
    await page.getByTestId('level-card-train_dog').click();
    await expect(page.getByTestId('word-train-stage')).toBeVisible();
    await page.getByTestId('letter-block-D').click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/iphone15pm_05_train_bluey.png` });

    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    expect(errors).toEqual([]);
  });
});

test.describe('小诺拼拼宝 — Compact Phone Portrait (390x844) Overflow Check', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('adapts cleanly to 390x844 with zero horizontal overflow', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByTestId('home-world-stage')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

    await page.getByTestId('world-card-bluey').click();
    await page.getByTestId('level-card-bluey_balloon').click();
    await expect(page.getByTestId('jigsaw-board')).toBeVisible();
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/phone390_01_jigsaw.png` });

    expect(errors).toEqual([]);
  });
});
