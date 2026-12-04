function mountCasePlayer(message, canvas, playback, notation, options, zoom, viewpoints, camera, speedInput, saveSpeed) {
  const root = document.createElement('main');
  root.className = 'player-root';
  const puzzle = document.createElement('div');
  puzzle.className = 'player-puzzle';
  const stage = document.createElement('div');
  stage.className = 'player-stage';
  const speedLabel = document.createElement('label');
  speedLabel.className = 'player-speed';
  speedLabel.textContent = '배속 ▾';
  const speed = document.createElement('select');
  speed.setAttribute('aria-label', '자동재생 배속');
  for (const ms of [200, 400, 600, 800]) speed.add(new Option(ms + ' ms', ms));
  speed.value = speedInput.value = '400';
  speed.onchange = () => {
    speedInput.value = speed.value;
    saveSpeed('speed', Number(speed.value));
  };
  speedLabel.append(speed);
  stage.append(canvas, speedLabel);
  puzzle.append(stage, playback);

  const info = document.createElement('div');
  info.className = 'player-info';
  const setup = document.createElement('section');
  const title = document.createElement('h2');
  title.textContent = '시작 setup';
  const setupText = document.createElement('p');
  setupText.className = 'player-setup';
  setup.append(title, setupText);
  const settings = document.createElement('section');
  settings.className = 'player-settings';
  const settingsTitle = document.createElement('h2');
  settingsTitle.textContent = '표시 및 시점 설정';
  viewpoints.append(camera);
  settings.append(settingsTitle, options, zoom, viewpoints);
  info.append(setup, notation, settings);
  root.append(message, puzzle, info);
  document.body.append(root);
  const targetOrigin = location.protocol === 'file:' ? '*' : location.origin;
  new ResizeObserver(() => {
    const height = Math.ceil(root.getBoundingClientRect().height);
    if (height > 0) window.parent.postMessage({type: 'alg-note-player-size', height}, targetOrigin);
  }).observe(root);
  return {speed, setupText};
}
