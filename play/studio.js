// A static, prelit 3D model. The camera and the clickable desktop share
// the same orthographic projection. Only camera movement needs new frames.
const scene = document.querySelector('.studio');
const canvas = document.querySelector('#model');
const screenPanel = document.querySelector('.panel');
const overview = document.querySelector('#overview');
const front = document.querySelector('#front');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const camera = {position: 0, target: 0};
let drawModel, frame, layout;

function createRenderer(gl, data) {
  // Each vertex is a 3D position in 1/4096 units, a unit normal and baked
  // RGB lighting. The remaining bytes are signed deltas of triangle indices.
  const count = new DataView(data).getUint32(0, true);
  const vertices = new Uint8Array(data, 4, count * 12);
  const bytes = new Uint8Array(data, 4 + count * 12);
  const indices = new Uint32Array(bytes.length);
  let length = 0, last = 0, shift = 0, value = 0;
  for (const byte of bytes) {
    value |= (byte & 127) << shift;
    if (byte & 128) {
      shift += 7;
      continue;
    }
    last += (value >>> 1) ^ -(value & 1);
    indices[length++] = last;
    shift = value = 0;
  }

  const program = gl.createProgram();
  function shader(type, code) {
    const stage = gl.createShader(type);
    gl.shaderSource(stage, code);
    gl.compileShader(stage);
    gl.attachShader(program, stage);
    gl.deleteShader(stage);
  }
  shader(gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 ink;
    uniform vec3 right, up, direction, aim;
    uniform vec2 scale, offset;
    out vec3 color;
    void main(){
      vec3 p = point / 4096.0 - aim;
      vec2 xy = vec2(dot(p, right), dot(p, up));
      gl_Position = vec4(xy * scale + offset, dot(p, direction) / 16.0, 1.);
      color = ink;
      if (normal.z != 0. || normal.x != 0. || normal.y != 0.) {
        vec3 n = normalize(normal);
        float edge = pow(max(0., 1. - abs(dot(n, direction))), 3.);
        vec3 light = normalize(vec3(-.49, -.455, .988));
        float highlight = pow(max(0.,dot(n, normalize(light - direction))),19.);
        color += vec3(1.,.96,.86) * (.075 * edge + .09 * highlight);
      }
    }`);
  shader(gl.FRAGMENT_SHADER, `#version 300 es
    precision mediump float;
    in vec3 color;
    out vec4 pixel;
    void main(){pixel = vec4(color, 1.);}`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('3D unavailable');
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 3, gl.SHORT, false, 12, 0);
  gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 6);
  gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 12, 9);
  for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices.subarray(0, length), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(247/255, 244/255, 235/255, 1);
  const uniform = name => gl.getUniformLocation(program, name);
  const right = uniform('right'), up = uniform('up'), direction = uniform('direction');
  const aim = uniform('aim'), scale = uniform('scale'), offset = uniform('offset');

  return ({cx, sx, cy, sy, target, unit, center}) => {
    const {width, height} = layout;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(right, cx, -sx, 0);
    gl.uniform3f(up, sx*sy, cx*sy, cy);
    gl.uniform3f(direction, sx*cy, cx*cy, -sy);
    gl.uniform3fv(aim, target);
    gl.uniform2f(scale, 2*unit/width, 2*unit/height);
    gl.uniform2f(offset, 0, 1 - 2*center/height);
    gl.drawElements(gl.TRIANGLES, length, gl.UNSIGNED_INT, 0);
  };
}

function paint(t) {
  const {width, desk, close, startY, endY} = layout;
  const yaw = (1-t)*32*Math.PI/180;
  const tilt = (22-19*t)*Math.PI/180;
  const cx = Math.cos(yaw), sx = Math.sin(yaw);
  const cy = Math.cos(tilt), sy = Math.sin(tilt);
  const target = [-.14*(1-t), -.25-.4625*t, 2.26+2.035*t];
  const unit = desk * Math.pow(close / desk, t);
  // Interpolate the glass center on screen so the monitor stays below
  // the header throughout the move, even while its scale increases.
  const x = -target[0], y = -.7125-target[1], z = 4.295-target[2];
  const initialY = startY - desk * 1.7677;
  const top = initialY + (endY-initialY)*t;
  const center = top + unit*(sy*(sx*x + cx*y) + cy*z);
  if (drawModel) {
    drawModel({cx, sx, cy, sy, target, unit, center});
  } else {
    const photo = t === 1 ? front : overview;
    front.hidden = t !== 1;
    overview.hidden = t === 1;
    photo.style.width = unit * (t === 1 ? 10.4 : 12.2) + 'px';
    photo.style.top = center + 'px';
  }
  // The monitor's glass lies in a vertical plane centered at (0, -.7125, 4.295).
  const left = width/2 + unit*(cx*x - sx*y);
  const scale = unit * 2.289 / 800;
  screenPanel.style.transform = `matrix(${cx*scale},${-sx*sy*scale},0,${cy*scale},${left},${top}) translate(-50%,-50%)`;
}

function resizeStudio() {
  const width = scene.clientWidth, height = scene.clientHeight;
  const header = document.querySelector('header').getBoundingClientRect().bottom;
  // Size the overview independently of which control is visible on resize.
  const bottom = height - (height <= 560 ? 55 : Math.max(14, .052*height) + 54);
  const desk = Math.max(1, Math.min(width/10.55, (bottom-header-12)/6.97, 148));
  const close = Math.max(1,Math.min(width/2.72, (height-header-18)/2.24));
  const startY = Math.min((header+bottom)/2, height*(width/height < .8 ? .45 : .49));
  const endY = height*.445;
  layout = {width,height,desk,close,startY,endY:Math.max(endY,header+close+6)};
  const ratio = Math.min(2, devicePixelRatio || 1, 2600/Math.max(width,height));
  canvas.width = Math.round(width*ratio);
  canvas.height = Math.round(height*ratio);
  paint(camera.position);
}

function moveCamera(open, animate) {
  cancelAnimationFrame(frame);
  camera.target = open ? 1 : 0;
  if (!drawModel || !animate || reducedMotion.matches) {
    camera.position = camera.target;
    paint(camera.position);
    return;
  }
  const from = camera.position;
  const start = performance.now();
  const duration = 850 * Math.sqrt(Math.abs(camera.target-from));
  function advance(now) {
    const u = duration ? Math.max(0,Math.min(1,(now-start)/duration)) : 1;
    camera.position = from + (camera.target-from) * u*u*(3-2*u);
    paint(camera.position);
    if (u < 1) frame = requestAnimationFrame(advance);
  }
  frame = requestAnimationFrame(advance);
}

function useStills() {
  drawModel = null;
  moveCamera(camera.target === 1, false);
  canvas.hidden = true;
}
async function loadStudio() {
  if (!window.DecompressionStream) return;
  const gl = canvas.getContext('webgl2', {alpha:false, antialias:true});
  if (!gl) return;
  canvas.addEventListener('webglcontextlost', useStills);
  const res = await fetch('studio.bin.gz');
  if (!res.ok) return;
  const file = await res.blob();
  const compressed = new Uint8Array(await file.slice(0,2).arrayBuffer());
  const data = compressed[0] === 31 && compressed[1] === 139
    ? await new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : await file.arrayBuffer();
  if (gl.isContextLost()) return;
  drawModel = createRenderer(gl,data);
  paint(camera.position);
  canvas.hidden = false;
  overview.hidden = front.hidden = true;
}
resizeStudio();
window.addEventListener('resize',resizeStudio);
window.addEventListener('pageshow',resizeStudio);
loadStudio().catch(useStills);
