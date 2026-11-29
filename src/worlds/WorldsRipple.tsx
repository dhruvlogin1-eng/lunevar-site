import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import { FLAVOUR_KEYS } from '../theme/flavours'
import { WORLD_ASPECT, WORLD_BOTTLE, worldPhoto } from './worldsData'

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform float uIndexA;
  uniform float uIndexB;
  uniform float uProgress;
  uniform float uTime;
  uniform float uMotion;
  uniform vec2 uRes;
  varying vec2 vUv;

  const float IMG_ASPECT = ${WORLD_ASPECT.toFixed(5)};
  const vec2 FOCUS = vec2(${WORLD_BOTTLE.x.toFixed(3)}, ${(1 - WORLD_BOTTLE.y).toFixed(3)});

  // object-fit: cover, plus a slow Ken Burns drift anchored on the bottle.
  vec2 coverUv(vec2 uv, float slot) {
    float viewAspect = uRes.x / uRes.y;
    vec2 scale = viewAspect > IMG_ASPECT
      ? vec2(1.0, IMG_ASPECT / viewAspect)
      : vec2(viewAspect / IMG_ASPECT, 1.0);
    uv = (uv - 0.5) * scale + 0.5;
    float t = uTime * uMotion;
    float zoom = 1.06 + 0.04 * sin(t * 0.07 + slot * 1.9);
    vec2 pan = vec2(sin(t * 0.05 + slot), cos(t * 0.043 + slot * 2.3)) * 0.012;
    return (uv - FOCUS) / zoom + FOCUS + pan;
  }

  void main() {
    vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
    vec2 origin = FOCUS;
    vec2 d2 = (vUv - origin) * aspect;
    float d = length(d2);
    vec2 dir = d2 / max(d, 1e-4) / aspect;

    // A liquid ring expands from the bottle; behind the front, the new photo.
    float r = uProgress * 2.3;
    float strength = sin(uProgress * 3.14159);
    float front = exp(-pow((d - r) / 0.16, 2.0));
    float ripples = sin(d * 34.0 - uProgress * 26.0);
    vec2 disp = dir * ripples * strength * (0.006 + front * 0.03);

    vec4 a = texture2D(uTexA, coverUv(vUv + disp, uIndexA));
    vec4 b = texture2D(uTexB, coverUv(vUv - disp * 0.7, uIndexB));
    float reveal = (1.0 - smoothstep(r - 0.14, r, d)) * smoothstep(0.0, 0.02, uProgress);
    gl_FragColor = mix(a, b, reveal);
    gl_FragColor.rgb *= 1.0 + front * strength * 0.35;

    #include <colorspace_fragment>
  }
`

function RipplePlane({ index, motion }: { index: number; motion: boolean }) {
  const material = useRef<THREE.ShaderMaterial>(null)
  const { size } = useThree()
  const [textures, setTextures] = useState<THREE.Texture[] | null>(null)
  const shown = useRef(index)
  const tween = useRef<gsap.core.Tween | null>(null)

  useEffect(() => {
    let cancelled = false
    const loader = new THREE.TextureLoader()
    Promise.all(FLAVOUR_KEYS.map((key) => loader.loadAsync(worldPhoto(key)))).then((loaded) => {
      if (cancelled) return loaded.forEach((t) => t.dispose())
      for (const t of loaded) {
        t.colorSpace = THREE.SRGBColorSpace
        t.minFilter = THREE.LinearFilter
        t.generateMipmaps = false
      }
      setTextures(loaded)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => () => textures?.forEach((t) => t.dispose()), [textures])

  const uniforms = useMemo(
    () => ({
      uTexA: { value: null as THREE.Texture | null },
      uTexB: { value: null as THREE.Texture | null },
      uIndexA: { value: index },
      uIndexB: { value: index },
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uMotion: { value: motion ? 1 : 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
    }),
    [],
  )

  // Initial textures once loaded.
  useEffect(() => {
    if (!textures) return
    uniforms.uTexA.value = textures[shown.current]
    uniforms.uTexB.value = textures[shown.current]
  }, [textures, uniforms])

  // Ripple to the new flavour whenever the index changes.
  useEffect(() => {
    if (!textures || index === shown.current) return
    const u = uniforms
    if (tween.current) {
      // Interrupted mid-ripple: carry on from whichever photo dominates.
      tween.current.kill()
      if (u.uProgress.value > 0.5) {
        u.uTexA.value = u.uTexB.value
        u.uIndexA.value = u.uIndexB.value
      }
    }
    u.uTexB.value = textures[index]
    u.uIndexB.value = index
    u.uProgress.value = 0
    shown.current = index
    tween.current = gsap.to(u.uProgress, {
      value: 1,
      duration: motion ? 1.9 : 0.01,
      ease: 'power3.inOut',
      onComplete: () => {
        u.uTexA.value = u.uTexB.value
        u.uIndexA.value = u.uIndexB.value
        u.uProgress.value = 0
        tween.current = null
      },
    })
  }, [index, textures, uniforms, motion])

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime
    uniforms.uRes.value.set(size.width, size.height)
  })

  if (!textures) return null
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  )
}

/** Desktop-only WebGL photo layer. Paused whenever the section is off-screen. */
export default function WorldsRipple({
  index,
  active,
  motion,
}: {
  index: number
  active: boolean
  motion: boolean
}) {
  return (
    <Canvas
      className="worlds__canvas"
      frameloop={active ? 'always' : 'never'}
      resize={{ offsetSize: true }}
      dpr={[1, 1.75]}
      flat
      gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <RipplePlane index={index} motion={motion} />
    </Canvas>
  )
}
