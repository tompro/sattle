import { encode, toSvg } from '@forgesworn/qr';
import { test, expect } from '../fixtures';
import { createFreshWallet } from '../helpers/wallet';

for (const blockWasm of [false, true]) {
  test(`scan a Lightning address and stop the camera${blockWasm ? ' without WASM' : ''}`, async ({
    page,
  }) => {
    await createFreshWallet(page);
    const address = 'scanner@example.test';
    let requested = false;
    await page.route(/\.wasm(?:\?|$)/, (route) => {
      requested = true;
      return blockWasm ? route.abort() : route.continue();
    });
    await page.evaluate(
      async (svg) => {
        const image = new Image();
        image.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 512;
        const ctx = canvas.getContext('2d')!;
        navigator.mediaDevices.getUserMedia = () => {
          const stream = canvas.captureStream(10);
          const timer = setInterval(() => {
            if (stream.active) ctx.drawImage(image, 0, 0, 512, 512);
            else {
              clearInterval(timer);
              document.body.dataset.camera = 'stopped';
            }
          }, 100);
          return Promise.resolve(stream);
        };
      },
      toSvg(encode(address)),
    );

    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await expect(page.locator('.q-dialog textarea').first()).toHaveValue(address);
    expect(requested).toBe(true);
    await expect(page.locator('body')).toHaveAttribute('data-camera', 'stopped');
  });
}

test('cancel while the camera permission prompt is still open', async ({ page }) => {
  await createFreshWallet(page);
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () =>
      new Promise<MediaStream>((resolve) => {
        document.body.dataset.camera = 'waiting';
        window.addEventListener(
          'grant-camera',
          () => {
            const stream = document.createElement('canvas').captureStream();
            const track = stream.getVideoTracks()[0];
            const stop = track.stop.bind(track);
            track.stop = () => {
              stop();
              document.body.dataset.camera = track.readyState;
            };
            resolve(stream);
          },
          { once: true },
        );
      });
  });
  await page.getByRole('button', { name: 'Scan', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-camera', 'waiting');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.locator('.scanner-box')).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('grant-camera')));
  await expect(page.locator('body')).toHaveAttribute('data-camera', 'ended');
});
