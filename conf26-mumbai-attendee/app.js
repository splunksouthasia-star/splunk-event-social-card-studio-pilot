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
const portrait = { x: 871, y: 224, radius: 145, stroke: 9 };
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

function prepareArtwork(image) {
  const layer = document.createElement('canvas');
  layer.width = image.naturalWidth;
  layer.height = image.naturalHeight;
  const layerCtx = layer.getContext('2d');
  layerCtx.drawImage(image, 0, 0);

  // Feather the artwork's perimeter so its own colors blend into the card.
  layerCtx.globalCompositeOperation = 'destination-in';
  const horizontal = layerCtx.createLinearGradient(0, 0, layer.width, 0);
  horizontal.addColorStop(0, 'transparent');
  horizontal.addColorStop(0.09, '#ffffff');
  horizontal.addColorStop(0.91, '#ffffff');
  horizontal.addColorStop(1, 'transparent');
  layerCtx.fillStyle = horizontal;
  layerCtx.fillRect(0, 0, layer.width, layer.height);

  const vertical = layerCtx.createLinearGradient(0, 0, 0, layer.height);
  vertical.addColorStop(0, 'transparent');
  vertical.addColorStop(0.17, '#ffffff');
  vertical.addColorStop(0.89, '#ffffff');
  vertical.addColorStop(1, 'transparent');
  layerCtx.fillStyle = vertical;
  layerCtx.fillRect(0, 0, layer.width, layer.height);
  return layer;
}

function drawPortrait() {
  const { x, y, radius, stroke } = portrait;
  const diameter = radius * 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#201729';
  ctx.fillRect(x - radius, y - radius, diameter, diameter);
  if (state.photo) {
    const image = state.photo;
    const cropScale = diameter / Math.min(image.naturalWidth, image.naturalHeight) * state.zoom;
    const width = Math.max(diameter, image.naturalWidth * cropScale);
    const height = Math.max(diameter, image.naturalHeight * cropScale);
    const extraX = (width - diameter) / 2;
    const extraY = (height - diameter) / 2;
    ctx.drawImage(image, x - width / 2 + state.x * extraX, y - height / 2 + state.y * extraY, width, height);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '500 23px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Add your photo', x, y);
  }
  ctx.restore();

  // The photo extends beneath the stroke, so the ring always covers the crop edge.
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = '#FF655D';
  ctx.lineWidth = stroke;
  ctx.stroke();
}

function render() {
  if (!state.ready) return;
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  const base = ctx.createLinearGradient(0, 0, 1080, 1080);
  base.addColorStop(0, '#110b19');
  base.addColorStop(0.46, '#071337');
  base.addColorStop(1, '#241020');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const glow = ctx.createRadialGradient(0, 670, 0, 0, 670, 720);
  glow.addColorStop(0, '#541236');
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(state.artwork, 15, 269);

  const logoWidth = 240;
  const logoHeight = logoWidth * state.logo.naturalHeight / state.logo.naturalWidth;
  ctx.drawImage(state.logo, 64, 44, logoWidth, logoHeight);

  drawPortrait();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 79px Inter, Arial, sans-serif';
  ctx.fillText('I’m attending', 64, 237);
  ctx.font = '600 60px Inter, Arial, sans-serif';
  ctx.fillText('.conf26 Unpacked', 64, 312);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(64, 918.5);
  ctx.lineTo(1016, 918.5);
  ctx.stroke();
  ctx.font = '600 55px Inter, Arial, sans-serif';
  ctx.fillText('Mumbai', 64, 982);
  ctx.font = '500 31px Inter, Arial, sans-serif';
  ctx.fillText('18 December 2026', 64, 1028);
  ctx.textAlign = 'right';
  ctx.fillText('#confunpackedBOM26', 1016, 1028);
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
  loadImage('mumbai-gateway-artwork.png'),
  loadImage('assets/splunk-by-cisco-white.svg'),
  document.fonts.load('600 79px Inter').catch(() => {}),
]).then(([artwork, logo]) => {
  state.artwork = prepareArtwork(artwork);
  state.logo = logo;
  state.ready = true;
  render();
  downloadButton.disabled = !state.photo;
}).catch(() => {
  photoStatus.textContent = 'The event artwork could not be loaded. Refresh this page to try again.';
});
