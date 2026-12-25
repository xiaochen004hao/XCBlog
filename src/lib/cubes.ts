// A tiny instanced-cube renderer on WebGL2. The depth buffer does all the sorting,
// so faces can never overlap in the wrong order, whatever the angle.

/** Floats per instance: position xyz, scale, colour rgb, glow, tumble xy */
export const STRIDE = 10;

const VERT = `#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in vec4 ips;   // xyz position, w scale
layout(location=3) in vec4 icol;  // rgb colour, a glow
layout(location=4) in vec2 ispin; // debris tumble
uniform mat3 rot;
uniform float half_;              // world units from centre to canvas edge
out vec3 vN; out vec3 vL; out vec3 vFace; out vec4 vCol;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0, 0,c,s, 0,-s,c);}
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s, 0,1,0, s,0,c);}
void main(){
  mat3 t = ry(ispin.y) * rx(ispin.x);
  vec3 w = rot * (ips.xyz + t * p * ips.w);
  vN = rot * t * n; vL = p; vFace = n; vCol = icol;
  float D = 70.0, f = D / (D - w.z);
  gl_Position = vec4(w.xy * f / half_, -w.z / 40.0, 1.0);
}`;

const FRAG = `#version 300 es
precision mediump float;
in vec3 vN; in vec3 vL; in vec3 vFace; in vec4 vCol;
uniform float flash;
uniform vec3 rim;
out vec4 o;
void main(){
  vec3 N = normalize(vN);
  float key = max(dot(N, normalize(vec3(-0.35, 0.75, 0.55))), 0.0);
  float fill = max(dot(N, normalize(vec3(0.8, -0.1, 0.35))), 0.0);
  float lit = 0.5 + 0.55 * key + 0.18 * fill;
  // bevelled block edges: the two largest local coordinates meet at an edge
  vec3 a = abs(vL) * (1.0 - abs(vFace));
  float edge = smoothstep(0.39, 0.49, max(a.x, max(a.y, a.z)));
  float glow = vCol.a;
  vec3 c = vCol.rgb * mix(lit, 0.9 + 0.14 * key, glow);
  c = mix(c, mix(rim, vec3(0.78, 1.0, 1.0), glow), edge * mix(0.2, 0.34, glow));
  c = mix(c, vec3(0.93, 1.0, 1.0), flash);
  o = vec4(c, 1.0);
}`;

function cubeMesh() {
  const out: number[] = [];
  for (let axis = 0; axis < 3; axis++)
    for (const s of [-1, 1]) {
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      const corner = (a: number, b: number) => {
        const p = [0, 0, 0], n = [0, 0, 0];
        p[axis] = s * 0.5;
        p[u] = a * 0.5;
        p[v] = b * 0.5;
        n[axis] = s;
        out.push(...p, ...n);
      };
      // counter-clockwise when seen from outside
      const q: [number, number][] = s > 0 ? [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] : [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]];
      q.forEach(([a, b]) => corner(a, b));
    }
  return new Float32Array(out);
}

export function createCubes(canvas: HTMLCanvasElement, count: number) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const attr = (loc: number, size: number, stride: number, offset: number, divisor = 0) => {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(loc, divisor);
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, cubeMesh(), gl.STATIC_DRAW);
  attr(0, 3, 6, 0);
  attr(1, 3, 6, 3);
  const data = new Float32Array(count * STRIDE);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  attr(2, 4, STRIDE, 0, 1);
  attr(3, 4, STRIDE, 4, 1);
  attr(4, 2, STRIDE, 8, 1);

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  const uRot = gl.getUniformLocation(prog, "rot");
  const uHalf = gl.getUniformLocation(prog, "half_");
  const uFlash = gl.getUniformLocation(prog, "flash");
  const uRim = gl.getUniformLocation(prog, "rim");

  return {
    data,
    draw(rot: Float32Array, half: number, flash: number, rim: number[]) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(uRot, false, rot);
      gl.uniform1f(uHalf, half);
      gl.uniform1f(uFlash, flash);
      gl.uniform3fv(uRim, rim);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
    },
  };
}
