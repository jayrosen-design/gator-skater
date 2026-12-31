// How sunlight lands: two shadow maps that share one sun, shadows that are crisp
// where a thing stands and soft where it hangs high overhead, and light that
// goes into skin and leaves on one side and comes out of the other.
import { ShaderChunk } from '../vendor/three.module.min.js';

export const SOFT = 0.035; // metres of blur for every metre between a thing and its shadow

// The blur, in texels, over the whole depth of a light's shadow camera.
export const spread = ({ camera: c, mapSize }) => ((SOFT * (c.far - c.near)) / (c.right - c.left)) * mapSize.x;

const swap = (name, from, to) => {
  const chunk = ShaderChunk[name];
  if (!(typeof from === 'string' ? chunk.includes(from) : from.test(chunk))) throw new Error(`Unexpected three.js shader: ${name}`);
  ShaderChunk[name] = chunk.replace(from, to);
};

// Looks round for whatever is in the way, and blurs by how far off that is. On
// ground that slopes away from the light the depths to compare slope with it.
const PENUMBRA = `#ifdef USE_SHADOWMAP
  #if defined( SHADOWMAP_TYPE_BASIC )
    const mat2 GOLDEN = mat2( -0.73737, 0.67549, -0.67549, -0.73737 );
    float penumbra( sampler2D map, vec2 texel, float spread, vec3 at, vec2 slope ) {
      float turn = 6.2832 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
      vec2 way = vec2( cos( turn ), sin( turn ) );
      float lit = 0.0;
      float wide = 1.3;
      if ( spread > 0.0 ) {
        float near = 0.0, hits = 0.0;
        for ( int i = 0; i < 8; i ++ ) {
          vec2 o = way * ( ( float( i ) + 0.5 ) / 8.0 ) * 11.0 * texel; // most of them close by, or a thin pole slips through
          float gap = at.z + clamp( dot( o, slope ), -0.004, 0.004 ) - texture2D( map, at.xy + o ).r;
          if ( gap > 0.0 ) { near += gap; hits += 1.0; }
          way = GOLDEN * way;
        }
        if ( hits < 0.5 ) return 1.0;
        wide = clamp( spread * near / hits, 1.3, 14.0 );
        if ( hits > 7.5 && wide < 9.0 ) return 0.0;
      }
      int taps = spread > 0.0 ? 14 : 5;
      for ( int i = 0; i < taps; i ++ ) {
        vec2 o = way * sqrt( ( float( i ) + 0.5 ) / float( taps ) ) * wide * texel;
        lit += step( at.z + clamp( dot( o, slope ), -0.004, 0.004 ), texture2D( map, at.xy + o ).r );
        way = GOLDEN * way;
      }
      return lit / float( taps );
    }
  #endif
`;

const SEEP = `
  // Sunlight as it reached this pixel, and as it would have been but for the
  // sharp shadow map, in which whoever is on the move also shades themselves.
  vec3 sunIn = vec3( 0.0 ), sunFree = vec3( 0.0 );
  #if NUM_DIR_LIGHTS > 0
    // Light that wanders about under a skin, \`deep\` being how far each colour
    // gets, and light from behind that comes through where it is \`thin\`.
    vec3 seep( vec3 n, vec3 toEye, vec3 deep, float thin ) {
      vec3 sun = directionalLights[ 0 ].direction;
      float d = dot( n, sun );
      vec3 round = max( vec3( 0.0 ), ( d + deep ) / ( ( 1.0 + deep ) * ( 1.0 + deep ) ) - max( 0.0, d ) );
      float through = pow( max( 0.0, dot( - toEye, normalize( sun + n * 0.45 ) ) ), 3.0 ) + 0.2 * max( 0.0, - d );
      return mix( sunIn, sunFree, 0.6 ) * ( round + sqrt( deep ) * through * thin );
    }
    // How thin a thing is where its surface \`n\` bends round to \`at\`: a claw or an ear
    // lets the light through and a back does not.
    float slight( vec3 n, vec3 at ) {
      return smoothstep( 9.0, 60.0, length( fwidth( n ) ) / max( 1e-5, length( fwidth( at ) ) ) );
    }
    // The same for a leaf, which is thin all over and turns the light yellow.
    vec3 glowing( vec3 n, vec3 toEye, vec3 leaf ) {
      vec3 sun = directionalLights[ 0 ].direction;
      return sunIn * pow( leaf, vec3( 0.8 ) ) * vec3( 0.95, 1.1, 0.32 ) * ( 0.3 * max( 0.0, - dot( n, sun ) ) + 1.5 * pow( max( 0.0, dot( - toEye, sun ) ), 4.0 ) );
    }
  #endif`;

let patched = false;
// `soft` for machines that can spare the work.
export function patchLight(soft) {
  if (patched) return;
  patched = true;
  ShaderChunk.lights_pars_begin += SEEP;
  // The first shadow map holds the whole level and is drawn once; the second is
  // a small, sharp one that follows the gator every frame.
  const chunk = ShaderChunk.lights_fragment_begin;
  const start = chunk.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )');
  const end = chunk.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  if (start < 0 || end < 0) throw new Error('Unexpected three.js light shader');
  const block = chunk.slice(start, end).replace(
    /RE_Direct\( directLight[^;]+;/,
    `#if ( UNROLLED_LOOP_INDEX == 0 )
      sunFree = directLight.color;
      #if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 1 )
      directionalLightShadow = directionalLightShadows[ 1 ];
      directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ 1 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 1 ] ) : 1.0;
      #endif
      sunIn = directLight.color;
      $&
    #endif`,
  );
  ShaderChunk.lights_fragment_begin = chunk.slice(0, start) + block + chunk.slice(end);
  if (!soft) return;
  // When post.js is to have the picture, alpha says how much of each pixel's light
  // came from all round, for that is what the shade in a corner takes away.
  swap('opaque_fragment', 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
    #if defined( OPAQUE ) && ! defined( TONE_MAPPING ) && ( defined( LAMBERT ) || defined( STANDARD ) )
      vec3 allRound = reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular;
      diffuseColor.a = clamp( ( allRound.r + allRound.g + allRound.b ) / max( 1e-4, outgoingLight.r + outgoingLight.g + outgoingLight.b ), 0.0, 1.0 );
    #elif defined( OPAQUE ) && ! defined( TONE_MAPPING )
      diffuseColor.a = 0.0;
    #endif
    gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
  swap('shadowmap_pars_fragment', '#ifdef USE_SHADOWMAP', PENUMBRA);
  const hard = /#else\s+float getShadow\( sampler2D shadowMap[\s\S]+?float shadow = 1\.0;/;
  swap('shadowmap_pars_fragment', hard, (text) => `${text}
      vec3 ax = dFdx( shadowCoord.xyz ), ay = dFdy( shadowCoord.xyz );
      float area = ax.x * ay.y - ax.y * ay.x;
      vec2 slope = area == 0.0 ? vec2( 0.0 ) : vec2( ay.y * ax.z - ax.y * ay.z, ax.x * ay.z - ay.x * ax.z ) / area;`);
  swap('shadowmap_pars_fragment', /float depth = texture2D\( shadowMap, shadowCoord\.xy \)\.r;\s+#ifdef USE_REVERSED_DEPTH_BUFFER\s+shadow = step\( depth, shadowCoord\.z \);\s+#else\s+shadow = step\( shadowCoord\.z, depth \);\s+#endif/, 'shadow = penumbra( shadowMap, 1.0 / shadowMapSize, shadowRadius, shadowCoord.xyz, slope );');
}
