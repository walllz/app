/* Optional wallpaper export and platform hand-off. Loaded only on explicit request. */
export function createWallpaperTools({ PLAT, fullUrl, dl, toast, wzEv }) {
  async function wallFile(wallpaper) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = fullUrl(wallpaper);
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(image, 0, 0, 1080, 1920);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    return blob && new File([blob], `wallzz-${wallpaper.id}.png`, { type: 'image/png' });
  }

  async function setWall(wallpaper, where) {
    wzEv('set_wall');
    if (PLAT.ios && navigator.share) {
      try {
        const file = await wallFile(wallpaper);
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file] });
          toast('«Save Image» را بزنید؛ بعد در Photos ← اشتراک ← Use as Wallpaper ' + where);
          return;
        }
      } catch (error) {
        if (error && error.name === 'AbortError') return;
      }
    }
    await dl(wallpaper, 'تصویر ذخیره شد');
    if (PLAT.android && !PLAT.ff) toast('حالا تنظیم والپیپر را باز کنید و همین تصویر را انتخاب کنید', 'باز کردن', 'openwp');
    else toast('از گالری آن را ' + where + ' تنظیم کنید');
  }

  return { setWall };
}
