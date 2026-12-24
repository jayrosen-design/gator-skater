import test from 'node:test';
import assert from 'node:assert/strict';
import { LAID } from '../js/masonry.js';
import { weather } from '../js/wear.js';

test('every kind of surface that can be worn down has its own shader', () => {
  [...LAID, 'stone', 'concrete', 'wood', 'steel', 'paint', 'plaster'].forEach((kind) => {
    const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>' };
    weather({}, kind, null, 2).onBeforeCompile(shader);
    assert.ok(shader.uniforms.tWear, kind);
    assert.doesNotMatch(shader.vertexShader + shader.fragmentShader, /undefined|NaN/, kind);
  });
});
