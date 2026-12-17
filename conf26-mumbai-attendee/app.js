const canvas = document.querySelector('#card-canvas');
const ctx = canvas.getContext('2d');
const photoInput = document.querySelector('#photo-upload');
const photoStatus = document.querySelector('#photo-status');
const cropControls = document.querySelector('#crop-controls');
const caption = document.querySelector('#caption');
const actionStatus = document.querySelector('#action-status');
const downloadButton = document.querySelector('#download-card');
const zoomInput = document.querySelector('#photo-zoom');
const xInput = document.querySelector('#photo-x');
const yInput = document.querySelector('#photo-y');
const layoutSize = 1254;
const portrait = { x: 1018, y: 419, radiusX: 179, radiusY: 183, stroke: 9.5 };
const state = { artwork: null, logo: null, ready: false, photo: null, zoom: 1, x: 0, y: 0 };
let photoRequest = 0;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function drawPortrait() {
  const { x, y, radiusX, radiusY, stroke } = portrait;
  const frameWidth = 2 * radiusX;
  const frameHeight = 2 * radiusY;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#371D42';
  ctx.fillRect(x - radiusX, y - radiusY, frameWidth, frameHeight);
  if (state.photo) {
    const image = state.photo;
    const cover = Math.max(frameWidth / image.naturalWidth, frameHeight / image.naturalHeight);
    const cropScale = cover * state.zoom;
    const width = image.naturalWidth * cropScale;
    const height = image.naturalHeight * cropScale;
    const extraX = Math.max(0, width - frameWidth) / 2;
    const extraY = Math.max(0, height - frameHeight) / 2;
    ctx.drawImage(image, x - width / 2 + state.x * extraX, y - height / 2 + state.y * extraY, width, height);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '500 27px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Add your photo', x, y);
  }
  ctx.restore();

  // The photo extends beneath the stroke, so the ring always covers the crop edge.
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#FF615A';
  ctx.lineWidth = stroke;
  ctx.stroke();
}

function render() {
  if (!state.ready) return;
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(canvas.width / layoutSize, canvas.height / layoutSize);
  ctx.drawImage(state.artwork, 0, 0, layoutSize, layoutSize);

  const logoWidth = 293;
  const logoHeight = logoWidth * state.logo.naturalHeight / state.logo.naturalWidth;
  ctx.drawImage(state.logo, 84, 61, logoWidth, logoHeight);

  drawPortrait();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 89px Inter, Arial, sans-serif';
  ctx.fillText('I’m attending', 124, 406);
  ctx.font = '600 69px Inter, Arial, sans-serif';
  ctx.fillText('.conf26 Unpacked', 124, 489);
  ctx.font = '700 83px Inter, Arial, sans-serif';
  ctx.fillText('Mumbai', 85, 839);
  ctx.font = '500 53px Inter, Arial, sans-serif';
  ctx.fillText('18 December 2026', 85, 913);
  ctx.font = '600 50px Inter, Arial, sans-serif';
  ctx.fillText('#confunpackedBOM26', 85, 1133);
  ctx.restore();
}

function setStatus(message) { actionStatus.textContent = message; }

photoInput.addEventListener('change', async () => {
  const [file] = photoInput.files;
  if (!file) return;
  const request = ++photoRequest;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024) {
    photoInput.value = '';
    photoStatus.textContent = 'Choose a PNG, JPEG, or WebP photo up to 20 MB.';
    return;
  }
  const url = URL.createObjectURL(file);
  try {
    const photo = await loadImage(url);
    if (request !== photoRequest) return;
    state.photo = photo;
    state.zoom = 1;
    state.x = 0;
    state.y = 0;
    zoomInput.value = '1';
    xInput.value = '0';
    yInput.value = '0';
    cropControls.classList.remove('hidden');
    downloadButton.disabled = !state.ready;
    photoStatus.textContent = `${file.name} is ready. Adjust the crop if needed.`;
    render();
  } catch {
    if (request !== photoRequest) return;
    photoStatus.textContent = 'That photo could not be opened. Choose another image.';
    photoInput.value = '';
  } finally {
    URL.revokeObjectURL(url);
  }
});

zoomInput.addEventListener('input', event => { state.zoom = Number(event.target.value); render(); });
xInput.addEventListener('input', event => { state.x = Number(event.target.value); render(); });
yInput.addEventListener('input', event => { state.y = Number(event.target.value); render(); });

downloadButton.addEventListener('click', () => {
  if (!state.ready || !state.photo) return;
  const link = document.createElement('a');
  link.download = 'conf26-unpacked-mumbai-attending-square.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
  setStatus('Your 1080 × 1080 PNG is downloaded.');
});

async function copyCaption() {
  try {
    await navigator.clipboard.writeText(caption.value.trim());
    setStatus('Caption copied.');
  } catch {
    caption.focus();
    caption.select();
    setStatus('Select and copy the caption from the text box.');
  }
}

document.querySelector('#copy-caption').addEventListener('click', copyCaption);
document.querySelector('#open-linkedin').addEventListener('click', async () => {
  await copyCaption();
  window.open('https://www.linkedin.com/feed/', '_blank', 'noopener,noreferrer');
});

Promise.all([
  loadImage('mumbai-gateway-square.png'),
  loadImage('assets/splunk-by-cisco-white.svg'),
  document.fonts.load('700 89px Inter').catch(() => {}),
]).then(([artwork, logo]) => {
  state.artwork = artwork;
  state.logo = logo;
  state.ready = true;
  render();
  downloadButton.disabled = !state.photo;
}).catch(() => {
  photoStatus.textContent = 'The event artwork could not be loaded. Refresh this page to try again.';
});
