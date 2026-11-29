import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import {
  BOTTLE_CX,
  FADE_START,
  LABEL,
  LIQUID_TOP,
  PHOTO_H,
  PHOTO_W,
  glslHalfWidth,
} from './bottleShape'

const STREAMS = 9 // nucleation points: vertical chains of bubbles
const PER_STREAM = 16
const LOOSE = 120 // free-rising bubbles
const INNER = STREAMS * PER_STREAM + LOOSE
const AMBIENT = 40

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  attribute vec4 aSeed;   // phase, speed, lateral (-1..1), size (photo px)
  attribute float aKind;  // 0 = in the liquid, 1 = ambient fizz in the air
  varying float vAlpha;
  varying float vKind;

  ${glslHalfWidth()}

  const float W = ${PHOTO_W.toFixed(1)};
  const float H = ${PHOTO_H.toFixed(1)};
  const float CX = ${BOTTLE_CX.toFixed(1)};

  void main() {
    float x;
    float y;
    float alpha;

    if (aKind < 0.5) {
      // Rise through the liquid, wobble, vanish at the surface.
      float p = fract(aSeed.x + uTime * aSeed.y);
      y = mix(H + 10.0, ${LIQUID_TOP.toFixed(1)}, p);
      float hw = max(bottleHalfWidth(y) - 18.0, 0.0);
      x = CX + aSeed.z * hw + sin(uTime * 2.1 + aSeed.x * 47.0) * 3.5;
      alpha = smoothstep(0.0, 0.05, p) * (1.0 - smoothstep(0.95, 1.0, p));
      // Hidden behind the opaque paper label.
      if (x > ${LABEL.x0.toFixed(1)} && x < ${LABEL.x1.toFixed(1)} &&
          y > ${LABEL.y0.toFixed(1)} && y < ${LABEL.y1.toFixed(1)}) alpha = 0.0;
    } else {
      // Ambient fizz drifting up past the bottle, behind the glass.
      float p = fract(aSeed.x + uTime * aSeed.y);
      y = mix(H + 80.0, -80.0, p);
      float side = aSeed.z < 0.0 ? -1.0 : 1.0;
      x = CX + side * (230.0 + abs(aSeed.z) * 640.0) + sin(uTime * 0.5 + aSeed.x * 23.0) * 38.0;
      alpha = 0.55 * smoothstep(0.0, 0.12, p) * (1.0 - smoothstep(0.7, 1.0, p));
      if (abs(x - CX) < bottleHalfWidth(y) + 10.0) alpha = 0.0;
    }

    // Match the bottle's bottom fade into darkness.
    alpha *= 1.0 - smoothstep(${FADE_START.toFixed(1)}, H, y);

    vAlpha = alpha;
    vKind = aKind;
    gl_Position = vec4(x / W * 2.0 - 1.0, 1.0 - y / H * 2.0, 0.0, 1.0);
    gl_PointSize = aSeed.w * uScale;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uTint;
  uniform vec3 uPaper;
  varying float vAlpha;
  varying float vKind;

  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float r = length(c);
    if (r > 1.0 || vAlpha <= 0.0) discard;

    float a;
    vec3 col;
    if (vKind < 0.5) {
      // Carbonation bubble: bright rim, lit centre, specular fleck.
      float rim = smoothstep(0.45, 0.85, r) * (1.0 - smoothstep(0.88, 1.0, r));
      float spec = 1.0 - smoothstep(0.0, 0.34, length(c - vec2(-0.3, -0.34)));
      a = rim * 1.0 + spec * 1.0 + 0.22;
      col = mix(uTint, uPaper, 0.7 + spec * 0.3);
    } else {
      // Out-of-focus bokeh in the air.
      a = (1.0 - smoothstep(0.55, 1.0, r)) * 0.35 + smoothstep(0.75, 0.95, r) * (1.0 - smoothstep(0.95, 1.0, r)) * 0.3;
      col = mix(uTint, uPaper, 0.35);
    }
    a *= vAlpha;
    gl_FragColor = vec4(col * a, a);
  }
`

function readCssColor(name: string): THREE.Color {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  // Shader output is written as-is, so keep the colour in sRGB.
  return new THREE.Color(value || 'white').convertLinearToSRGB()
}

function Bubbles() {
  const material = useRef<THREE.ShaderMaterial>(null)
  const { size, viewport } = useThree()

  const geometry = useMemo(() => {
    const total = INNER + AMBIENT
    const seeds = new Float32Array(total * 4)
    const kinds = new Float32Array(total)
    const positions = new Float32Array(total * 3)
    const streams = Array.from({ length: STREAMS }, () => ({
      lateral: Math.random() * 1.7 - 0.85,
      speed: 0.09 + Math.random() * 0.06,
      offset: Math.random(),
    }))
    for (let i = 0; i < total; i++) {
      const ambient = i >= INNER
      const stream = i < STREAMS * PER_STREAM ? streams[Math.floor(i / PER_STREAM)] : null
      if (stream) {
        // Evenly spaced along the chain, growing slightly as they rise.
        seeds[i * 4] = stream.offset + (i % PER_STREAM) / PER_STREAM
        seeds[i * 4 + 1] = stream.speed
        seeds[i * 4 + 2] = stream.lateral + (Math.random() - 0.5) * 0.04
        seeds[i * 4 + 3] = 6 + Math.random() * 4
      } else {
        seeds[i * 4] = Math.random()
        seeds[i * 4 + 1] = ambient ? 0.025 + Math.random() * 0.03 : 0.06 + Math.random() * 0.1
        seeds[i * 4 + 2] = Math.random() * 2 - 1
        seeds[i * 4 + 3] = ambient ? 8 + Math.random() * 16 : 5 + Math.pow(Math.random(), 2) * 11
      }
      kinds[i] = ambient ? 1 : 0
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
    g.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1))
    return g
  }, [])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScale: { value: 1 },
      uTint: { value: readCssColor('--flavour-accent') },
      uPaper: { value: readCssColor('--paper') },
    }),
    [],
  )

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((state) => {
    const m = material.current
    if (!m) return
    m.uniforms.uTime.value = state.clock.elapsedTime
    // photo px -> device px
    m.uniforms.uScale.value = (size.height / PHOTO_H) * viewport.dpr
  })

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        depthTest={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

/** Desktop-only WebGL fizz. Paused whenever the hero is off-screen. */
export default function HeroBubbles({ watch }: { watch: React.RefObject<HTMLElement | null> }) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const el = watch.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [watch])

  return (
    <Canvas
      className="hero__bubbles"
      frameloop={visible ? 'always' : 'never'}
      // Measure the untransformed size: the bottle is scaled/tilted by CSS.
      resize={{ offsetSize: true }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      <Bubbles />
    </Canvas>
  )
}
