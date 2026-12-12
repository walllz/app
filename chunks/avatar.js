/* Optional avatar image processing. Loaded only after a profile image is selected. */
export const processAvatar = (file) => new Promise((resolve, reject) => {
  if (!file || (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name || ''))) return reject('type');
  if (file.size > 25 * 1048576) return reject('big');
  const done = (source, width, height, finish) => {
    try {
      const size = 320;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const context = canvas.getContext('2d');
      const side = Math.min(width, height);
      context.fillStyle = '#fff';
      context.fillRect(0, 0, size, size);
      context.imageSmoothingQuality = 'high';
      context.drawImage(source, (width - side) / 2, (height - side) / 2, side, side, 0, 0, size, size);
      if (finish) finish();
      resolve(canvas.toDataURL('image/jpeg', 0.86));
    } catch (e) {
      if (finish) finish();
      reject('fail');
    }
  };
  const viaImage = () => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => done(image, image.naturalWidth, image.naturalHeight, () => URL.revokeObjectURL(url));
    image.onerror = () => { URL.revokeObjectURL(url); reject('fail'); };
    image.src = url;
  };
  if (window.createImageBitmap) {
    createImageBitmap(file, { imageOrientation: 'from-image' })
      .then((bitmap) => done(bitmap, bitmap.width, bitmap.height, () => bitmap.close && bitmap.close()))
      .catch(viaImage);
  } else {
    viaImage();
  }
});
