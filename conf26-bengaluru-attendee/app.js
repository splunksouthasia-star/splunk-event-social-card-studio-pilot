const canvas = document.querySelector('#card-canvas');
const ctx = canvas.getContext('2d');
const photoInput = document.querySelector('#photo-upload');
const photoStatus = document.querySelector('#photo-status');
const cropControls = document.querySelector('#crop-controls');
const caption = document.querySelector('#caption');
const actionStatus = document.querySelector('#action-status');
const downloadButton = document.querySelector('#download-card');
const state = { background: null, logo: null, photo: null, zoom: 1, x: 0, y: 0 };

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function render() {
  const scale = canvas.width / 1254;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.drawImage(state.background, 0, 0, 1254, 1254);

  const logoWidth = 300;
  const logoHeight = logoWidth * state.logo.height / state.logo.width;
  ctx.drawImage(state.logo, 70, 45, logoWidth, logoHeight);

  const photo = { x: 842, y: 240, size: 354 };
  const cx = photo.x + photo.size / 2;
  const cy = photo.y + photo.size / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, photo.size / 2 - 5, 0, Math.PI * 2);
  ctx.clip();
  if (state.photo) {
    const image = state.photo;
    const cropScale = Math.max(photo.size / image.width, photo.size / image.height) * state.zoom;
    const imageWidth = image.width * cropScale;
    const imageHeight = image.height * cropScale;
    const dx = (imageWidth - photo.size) / 2;
    const dy = (imageHeight - photo.size) / 2;
    ctx.drawImage(image,
      photo.x - dx + state.x * dx,
      photo.y - dy + state.y * dy,
      imageWidth,
      imageHeight);
  } else {
    ctx.fillStyle = 'rgba(37, 22, 48, .92)';
    ctx.fillRect(photo.x, photo.y, photo.size, photo.size);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '500 27px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Add your photo', cx, cy);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, 182, 0, Math.PI * 2);
  ctx.strokeStyle = '#FF655D';
  ctx.lineWidth = 12;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 88px Inter, Arial, sans-serif';
  ctx.fillText('I’m attending', 124, 333);
  ctx.font = '600 72px Inter, Arial, sans-serif';
  ctx.fillText('.conf26 Unpacked', 124, 431);
  ctx.font = '600 84px Inter, Arial, sans-serif';
  ctx.fillText('Bengaluru', 86, 772);
  ctx.font = '600 54px Inter, Arial, sans-serif';
  ctx.fillText('16 December 2026', 86, 869);
  ctx.font = '600 52px Inter, Arial, sans-serif';
  ctx.fillText('#confunpackedBLR26', 86, 1092);
  ctx.restore();
}

function setStatus(message) { actionStatus.textContent = message; }

photoInput.addEventListener('change', async () => {
  const [file] = photoInput.files;
  if (!file) return;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024) {
    photoInput.value = '';
    photoStatus.textContent = 'Choose a PNG, JPEG, or WebP photo up to 20 MB.';
    return;
  }
  const url = URL.createObjectURL(file);
  try {
    state.photo = await loadImage(url);
    state.zoom = state.photo.height > state.photo.width ? 1.16 : 1;
    state.x = 0;
    state.y = 0;
    document.querySelector('#photo-zoom').value = String(state.zoom);
    document.querySelector('#photo-x').value = '0';
    document.querySelector('#photo-y').value = '0';
    cropControls.classList.remove('hidden');
    downloadButton.disabled = false;
    photoStatus.textContent = `${file.name} is ready. Adjust the crop if needed.`;
    render();
  } catch {
    photoStatus.textContent = 'That photo could not be opened. Choose another image.';
    photoInput.value = '';
  } finally {
    URL.revokeObjectURL(url);
  }
});

document.querySelector('#photo-zoom').addEventListener('input', event => { state.zoom = Number(event.target.value); render(); });
document.querySelector('#photo-x').addEventListener('input', event => { state.x = Number(event.target.value); render(); });
document.querySelector('#photo-y').addEventListener('input', event => { state.y = Number(event.target.value); render(); });

downloadButton.addEventListener('click', () => {
  if (!state.photo) return;
  const link = document.createElement('a');
  link.download = 'conf26-unpacked-bengaluru-attending-square.png';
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
  loadImage('assets/background.png'),
  loadImage('assets/splunk-by-cisco-white.svg'),
]).then(([background, logo]) => {
  state.background = background;
  state.logo = logo;
  document.fonts?.load?.('600 88px Inter').finally(render) || render();
}).catch(() => {
  photoStatus.textContent = 'The event artwork could not be loaded. Refresh this page to try again.';
});
