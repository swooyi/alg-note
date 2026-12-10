// Rasterize the renderer itself so page chrome and CSS backgrounds stay out of the image.
async function puzzleBitmap(surface) {
  if (surface.tagName === 'CANVAS') return surface;
  const svg = surface.querySelector('svg');
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.outerHTML);
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext('2d').drawImage(image, 0, 0);
  return canvas;
}

async function croppedPuzzlePng(surface) {
  const canvas = await puzzleBitmap(surface);
  const {width, height} = canvas;
  const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
  let left = width, right = -1, top = height, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!pixels[(y * width + x) * 4 + 3]) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = y;
    }
  }
  if (right < left) throw new Error('복사할 퍼즐이 없습니다.');
  const crop = document.createElement('canvas');
  crop.width = right - left + 1; crop.height = bottom - top + 1;
  crop.getContext('2d').drawImage(canvas, -left, -top);
  return new Promise((resolve, reject) => crop.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG 생성 실패'))));
}

function saveSimulatorBlob(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob); link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

// GIF89a with a fixed RGB palette and 9-bit LZW codes. Reset before the dictionary grows to 10 bits.
function simulatorGif(width, height) {
  const word = n => [n & 255, n >> 8];
  const palette = [];
  for (let i = 0; i < 256; i++) palette.push(Math.round((i >> 5) * 255 / 7), Math.round(((i >> 2) & 7) * 255 / 7), (i & 3) * 85);
  const parts = ['GIF89a', new Uint8Array([...word(width), ...word(height), 247, 0, 0, ...palette,
    33, 255, 11]), 'NETSCAPE2.0', new Uint8Array([3, 1, 0, 0, 0])];
  return {
    frame(pixels, delay) {
      const bytes = [33, 249, 4, 0, ...word(delay), 0, 0, 44, 0, 0, 0, 0, ...word(width), ...word(height), 0, 8];
      const compressed = [];
      let bits = 0, buffer = 0;
      function emit(code) {
        buffer |= code << bits; bits += 9;
        while (bits >= 8) { compressed.push(buffer & 255); buffer >>= 8; bits -= 8; }
      }
      emit(256);
      const dict = new Map();
      let prefix = -1;
      for (let i = 0; i < pixels.length; i += 4) {
        const color = (pixels[i] & 224) | ((pixels[i+1] >> 3) & 28) | (pixels[i+2] >> 6);
        if (prefix < 0) { prefix = color; continue; }
        const key = prefix * 256 + color;
        if (dict.has(key)) { prefix = dict.get(key); continue; }
        emit(prefix);
        if (dict.size === 252) { emit(256); dict.clear(); }
        else dict.set(key, 258 + dict.size);
        prefix = color;
      }
      emit(prefix); emit(257);
      if (bits) compressed.push(buffer);
      for (let i = 0; i < compressed.length; i += 255) {
        const block = compressed.slice(i, i + 255);
        bytes.push(block.length, ...block);
      }
      bytes.push(0); parts.push(new Uint8Array(bytes));
    },
    finish: () => new Blob([...parts, new Uint8Array([59])], {type:'image/gif'})
  };
}

function simulatorSurface(doc) {
  return doc.querySelector('#cube-sim-canvas, #sim-canvas, #sim-view');
}

function simulatorHtml(snapshot, speed) {
  const script = '(' + runEngine.toString() + ')(null);';
  const json = JSON.stringify({snapshot, speed}).replaceAll('<', '\\u003c');
  return exportShell.replace('</body>', () => '<script type="application/json" id="saved-simulator">' + json +
    '</script><script>' + script.replace(/<\/script/gi, '<\\/script') + '</script></body>');
}

async function simulatorMovie(html, count, speed, format, status) {
  const mp4 = format === 'mp4';
  const mime = mp4 && ['video/mp4;codecs=avc1.42E01E', 'video/mp4'].find(type => window.MediaRecorder?.isTypeSupported(type));
  if (mp4 && !mime) throw new Error('이 브라우저에서는 MP4 저장을 지원하지 않습니다. GIF 저장을 이용하세요.');
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;left:-1200px;top:0;width:620px;height:620px;border:0;pointer-events:none';
  frame.setAttribute('aria-hidden','true'); frame.inert = true;
  const loaded = new Promise(resolve => { frame.onload = resolve; });
  frame.srcdoc = html;
  document.body.append(frame);
  let stream, recorder;
  try {
    await loaded;
    const win = frame.contentWindow, doc = frame.contentDocument;
    if (!doc.body.hasAttribute('data-simulator-ready')) throw new Error('영상용 시뮬레이터를 열 수 없습니다.');
    const surface = simulatorSurface(doc);
    if (surface.tagName === 'CANVAS') {
      surface.style.width = surface.style.height = '400px';
    }
    const button = name => doc.querySelector('[id$="sim-' + name + '"]');
    button('start').click();
    // Drive the isolated engine one frame at a time, including off-screen and slow renderers.
    let time = 0, pending = [];
    win.performance.now = () => time;
    win.requestAnimationFrame = callback => pending.push(callback);
    function advance(ms) {
      time += ms;
      const callbacks = pending; pending = [];
      callbacks.forEach(callback => callback(time));
    }
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 400;
    const ctx = canvas.getContext('2d', {willReadFrequently:!mp4});
    const gif = !mp4 && simulatorGif(canvas.width, canvas.height);
    const chunks = [];
    let stopped, recordingError;
    if (mp4) {
      stream = canvas.captureStream(30);
      recorder = new MediaRecorder(stream, {mimeType:mime});
      stopped = new Promise(resolve => { recorder.onstop = resolve; });
      recorder.onerror = event => { recordingError = event.error || new Error('MP4 인코딩 실패'); };
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.start();
    }
    async function capture(ms) {
      const bitmap = await puzzleBitmap(surface);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 400, 400);
      const scale = 400 / Math.max(bitmap.width, bitmap.height);
      const w = bitmap.width * scale, h = bitmap.height * scale;
      ctx.drawImage(bitmap, (400-w)/2, (400-h)/2, w, h);
      if (mp4) {
        await new Promise(resolve => setTimeout(resolve, ms));
        if (recordingError) throw recordingError;
      } else gif.frame(ctx.getImageData(0,0,400,400).data, Math.max(1,Math.round(ms/10)));
    }
    await capture(150);
    const samples = Math.max(2, Math.round(speed / (mp4 ? 40 : 60)));
    for (let index = 0; index < count; index++) {
      status.textContent = (index + 1) + ' / ' + count + ' 단계 저장 중';
      if (surface.closest('.fto-stage')) {
        if (index === 0) button('play').click();
      } else button('next').click();
      advance(0);
      for (let sample = 1; sample <= samples; sample++) {
        advance(speed / samples + 0.001);
        await capture(speed / samples);
      }
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    await capture(200);
    if (!mp4) return gif.finish();
    recorder.stop(); await stopped;
    if (!chunks.length) throw new Error('MP4 데이터를 생성하지 못했습니다.');
    return new Blob(chunks, {type:'video/mp4'});
  } finally {
    if (recorder?.state === 'recording') recorder.stop();
    stream?.getTracks().forEach(track => track.stop());
    frame.remove();
  }
}

function initSimulatorExport(stepCount) {
  if (document.body.classList.contains('case-player')) return;
  const surface = simulatorSurface(document);
  const panel = surface.closest('section');
  const controls = panel.querySelector('.sim-playback-controls');
  if (!surface.closest('.fto-stage')) (surface.closest('.sim-speed-stage') || surface).after(controls);
  const speed = panel.querySelector('input[id$="sim-speed"]');
  const saved = document.getElementById('saved-simulator');
  if (saved) {
    window.addEventListener('load', () => {
      const data = JSON.parse(saved.textContent);
      window.AlgNoteImageEngine.restore(data.snapshot);
      speed.value = data.speed;
      speed.dispatchEvent(new Event('change'));
      document.body.append(panel);
      for (const child of document.body.children) if (child !== panel) child.style.display = 'none';
      panel.querySelector('.sim-paint-toggle')?.setAttribute('hidden','');
      const paint = panel.querySelector('[id$="sim-paint"]');
      if (paint) paint.checked = false;
      document.title = panel.querySelector('h2').textContent;
      document.body.setAttribute('data-simulator-ready','');
    });
    return;
  }
  const menu = document.createElement('details');
  menu.className = 'sim-export';
  menu.innerHTML = '<summary>내보내기 ▾</summary><div></div>';
  controls.append(menu);
  const status = document.createElement('p');
  status.setAttribute('role','status'); status.className = 'sim-export-status';
  controls.after(status);
  let busy = false;
  for (const [format, label] of [['png','퍼즐 이미지 복사'],['gif','ALG 전체를 GIF로 저장'],['mp4','ALG 전체를 MP4로 저장'],['html','현재 상태를 HTML로 저장']]) {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = label;
    menu.lastElementChild.append(button);
    button.onclick = async () => {
      if (busy) return;
      menu.open = false; busy = true; menu.querySelector('summary').focus();
      try {
        if (format === 'png') {
          const png = croppedPuzzlePng(surface);
          try {
            await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);
            status.textContent = '퍼즐 이미지를 복사했습니다.';
          } catch {
            saveSimulatorBlob(await png, 'puzzle.png');
            status.textContent = '클립보드를 사용할 수 없어 PNG로 저장했습니다.';
          }
        } else {
          const count = stepCount();
          if (format !== 'html' && !count) throw new Error('재생할 수 있는 ALG를 입력하세요.');
          const snapshot = window.AlgNoteImageEngine.capture({forPlaybackExport:format !== 'html'});
          if (snapshot.controls) snapshot.controls['batch-json'] = '';
          const html = simulatorHtml(snapshot, Number(speed.value));
          const blob = format === 'html' ? new Blob([html], {type:'text/html;charset=utf-8'}) :
            await simulatorMovie(html, count, Number(speed.value), format, status);
          saveSimulatorBlob(blob, snapshot.puzzle + '-simulator.' + format);
          status.textContent = format.toUpperCase() + ' 파일을 저장했습니다.';
        }
      } catch (error) { status.textContent = error.message; }
      finally { busy = false; showGeneratorFeedback(status.textContent); status.textContent = ""; }
    };
  }
  document.addEventListener('click', event => { if (!menu.contains(event.target)) menu.open = false; });
  menu.onkeydown = event => { if (event.key === 'Escape') { menu.open = false; menu.firstElementChild.focus(); } };
}
