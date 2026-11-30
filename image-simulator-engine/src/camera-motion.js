// Camera-only animation; puzzle state and algorithm playback are independent.
function createCameraMotion() {
  let frame = 0, running = false;
  const queue = [];
  function next() {
    const job = queue.shift();
    if (!job) { running = false; return; }
    running = true;
    const update = job(), start = performance.now();
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320;
    function tick(now) {
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      update(t * t * (3 - 2 * t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else { frame = 0; next(); }
    }
    frame = requestAnimationFrame(tick);
  }
  return {
    enqueue(job) { queue.push(job); if (!running) next(); },
    cancel() { cancelAnimationFrame(frame); frame = 0; running = false; queue.length = 0; }
  };
}
// Interpolate a rotation matrix without shearing or shrinking the puzzle.
function cameraBasisTween(from, to) {
  const m = to.map(row => from.map(other => row.reduce((sum, v, i) => sum + v * other[i], 0)));
  const trace = m[0][0] + m[1][1] + m[2][2];
  let q;
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    q = [(m[2][1]-m[1][2])/s, (m[0][2]-m[2][0])/s, (m[1][0]-m[0][1])/s, s/4];
  } else {
    const i = m[0][0] > m[1][1] && m[0][0] > m[2][2] ? 0 : m[1][1] > m[2][2] ? 1 : 2;
    const j = (i+1)%3, k = (i+2)%3, s = Math.sqrt(1+m[i][i]-m[j][j]-m[k][k])*2;
    q = [0,0,0,(m[k][j]-m[j][k])/s];
    q[i] = s/4; q[j] = (m[j][i]+m[i][j])/s; q[k] = (m[k][i]+m[i][k])/s;
  }
  if (q[3] < 0) q = q.map(v => -v);
  const length = Math.hypot(...q.slice(0,3)), angle = 2*Math.atan2(length,q[3]);
  const axis = length > 1e-8 ? q.slice(0,3).map(v => v/length) : [1,0,0];
  return t => {
    if (t === 1) return to.map(row => [...row]);
    const [x,y,z] = axis, c = Math.cos(angle*t), s = Math.sin(angle*t), d = 1-c;
    const rotation = [[c+x*x*d,x*y*d-z*s,x*z*d+y*s],[y*x*d+z*s,c+y*y*d,y*z*d-x*s],[z*x*d-y*s,z*y*d+x*s,c+z*z*d]];
    return rotation.map(row => [0,1,2].map(j => row.reduce((sum,v,k) => sum+v*from[k][j],0)));
  };
}
