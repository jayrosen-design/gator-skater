// The world upside down, for whatever lies flat and shines: a lake, puddles, a
// polished floor. It is only drawn again from below while something that shows it
// is on the screen, and for one height at a time: the first of a level's that is.
import {
  Box3, Frustum, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Plane, Vector2, Vector3, Vector4, WebGLRenderTarget,
} from '../vendor/three.module.min.js';

// `mirror`: one over the size of the picture, whether there is anything in it,
// and how many times smaller it is. `wob` pushes it about, `blur` softens it.
export const MIRROR = `
  uniform sampler2D tMirror;
  uniform vec4 mirror;
  vec3 mirrored(vec2 wob, float blur) {
    vec2 at = gl_FragCoord.xy * mirror.xy;
    vec2 edge = smoothstep(vec2(0.0), vec2(0.06), at) * smoothstep(vec2(1.0), vec2(0.94), at);
    return textureLod(tMirror, vec2(1.0 - at.x, at.y) + wob * edge, blur).rgb;
  }`;

const SHRINK = 2;
const UP = new Vector3(0, 1, 0);

export class Mirror {
  constructor(heights) {
    this.heights = heights;
    [this.y] = heights;
    this.target = new WebGLRenderTarget(4, 4, {
      type: HalfFloatType, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true,
    });
    this.uniforms = { tMirror: { value: this.target.texture }, mirror: { value: new Vector4(0, 0, 0, SHRINK) } };
    this.camera = new PerspectiveCamera();
    this.shows = heights.map(() => []); // boxes round everything that shows it at each height
    this.hidden = []; // what only gets in the way
    this.frustum = new Frustum();
    this.view = new Matrix4();
    this.size = new Vector2();
    this.look = new Vector3();
    this.plane = new Plane();
    this.clip = new Vector4();
    this.q = new Vector4();
  }

  // Something flat that shows the reflection, and is not to be seen in it.
  add(mesh, y) {
    const i = this.heights.indexOf(y);
    if (i < 0) return false;
    mesh.updateMatrixWorld();
    this.shows[i].push(new Box3().setFromObject(mesh));
    this.hidden.push(mesh);
    return true;
  }

  seen(camera) {
    this.frustum.setFromProjectionMatrix(this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const found = this.shows.findIndex((boxes, i) => camera.position.y > this.heights[i] + 0.05 && boxes.some((box) => this.frustum.intersectsBox(box)));
    if (found >= 0) this.y = this.heights[found];
    return found >= 0;
  }

  // An eye as far below the surface as the real one is above it, which sees
  // nothing that is under the water.
  below(eye) {
    const { camera, look, plane, clip, q, y } = this;
    const flip = (v) => v.set(v.x, -v.y, v.z);
    camera.position.set(eye.position.x, 2 * y - eye.position.y, eye.position.z);
    camera.up.copy(flip(look.set(0, 1, 0).applyQuaternion(eye.quaternion)));
    flip(eye.getWorldDirection(look)).add(camera.position);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    camera.near = eye.near;
    camera.far = eye.far;
    camera.projectionMatrix.copy(eye.projectionMatrix);
    plane.setFromNormalAndCoplanarPoint(UP, look.set(0, y + 0.01, 0)).applyMatrix4(camera.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const p = camera.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    [p[2], p[6], p[10], p[14]] = [clip.x, clip.y, clip.z + 1, clip.w];
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    return camera;
  }

  render(renderer, scene, eye) {
    const { value } = this.uniforms.mirror;
    value.z = 0;
    if (!this.seen(eye)) return;
    const { x: w, y: h } = renderer.getDrawingBufferSize(this.size);
    this.target.setSize(Math.ceil(w / SHRINK), Math.ceil(h / SHRINK));
    const { autoUpdate } = renderer.shadowMap;
    const shown = this.hidden.map((o) => o.visible);
    this.hidden.forEach((o) => {
      o.visible = false;
    });
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, this.below(eye));
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = autoUpdate;
    this.hidden.forEach((o, i) => {
      o.visible = shown[i];
    });
    value.set(1 / w, 1 / h, 1, SHRINK);
  }

  off() {
    this.uniforms.mirror.value.z = 0;
  }

  dispose() {
    this.target.dispose();
  }
}
