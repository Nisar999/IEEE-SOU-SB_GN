import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import AlumniCard from './AlumniCard.jsx'

const Globe = lazy(() => import('react-globe.gl'))

const SOU = { lat: 23.1077, lng: 72.5936 }

const EARTH_MAP = 'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg'
const EARTH_BUMP = 'https://unpkg.com/three-globe/example/img/earth-topology.png'
const EARTH_SPEC = 'https://unpkg.com/three-globe/example/img/earth-water.png'
const STARFIELD = 'https://unpkg.com/three-globe/example/img/night-sky.png'

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * GlobeView
 * - Cinematic Intro: SOU -> India -> Global
 * - SOU Highlight: Pulsing ring
 * - Gradual Reveal: Alumni points appear during zoom-out
 */
const SOU_DATA = [{ lat: 23.1077, lng: 72.5936 }]

export default function GlobeView({ alumni = [], onIntroDone }) {
  const globeRef = useRef(null)
  const introStartedRef = useRef(false)
  const sceneConfiguredRef = useRef(false)
  const [isAnimating, setIsAnimating] = useState(true)
  const [pointsLimit, setPointsLimit] = useState(0)
  const [selectedAlumni, setSelectedAlumni] = useState(null)
  const [hoveredAlumni, setHoveredAlumni] = useState(null)
  const [pulse, setPulse] = useState(1)
  const [globeReady, setGlobeReady] = useState(false)

  // 1. Density Calculation (for Clustering Size)
  const alumniWithDensity = useMemo(() => {
    return alumni.map((a) => {
      const neighbors = alumni.filter(
        (other) =>
          other.linkedin !== a.linkedin &&
          Math.sqrt((a.lat - other.lat) ** 2 + (a.lng - other.lng) ** 2) < 8,
      ).length
      return { ...a, density: neighbors }
    })
  }, [alumni])

  // 2. Pulse Animation Loop
  useEffect(() => {
    let frame
    const animate = (time) => {
      setPulse(1 + 0.1 * Math.sin(time / 400))
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    let cancelled = false

    async function runIntroOnce() {
      if (!globeReady) return
      if (introStartedRef.current) return 
      introStartedRef.current = true

      const api = globeRef.current
      if (!api) return

      const controls = api.controls?.()
      if (controls) {
        controls.enabled = false
        controls.autoRotate = false
      }

      // Step 1: Focus on SOU (Ahmedabad) - Very Close
      console.log("[Intro] Step 1: SOU")
      api.pointOfView({ lat: 23.1077, lng: 72.5936, altitude: 0.15 }, 0)
      
      await wait(1800)
      if (cancelled) return

      // Step 2: Zoom out to India
      console.log("[Intro] Step 2: India")
      api.pointOfView({ lat: 20, lng: 78, altitude: 1.1 }, 2800)
      
      // Start revealing a few points halfway
      await wait(1400)
      if (cancelled) return
      setPointsLimit(Math.floor(alumni.length * 0.3))

      await wait(1400)
      if (cancelled) return

      // Step 3: Global View + Subtle Rotation
      console.log("[Intro] Step 3: Global")
      api.pointOfView({ lat: 0, lng: 30, altitude: 2.5 }, 3500)
      
      // Reveal more points during zoom
      await wait(1500)
      if (cancelled) return
      setPointsLimit(Math.floor(alumni.length * 0.7))

      await wait(2000)
      if (cancelled) return

      // Final: Enable interaction and idle rotation
      setPointsLimit(alumni.length)
      if (controls) {
        controls.enabled = true
        controls.autoRotate = true
        controls.autoRotateSpeed = 0.6
      }
      setIsAnimating(false)
      onIntroDone?.()
    }

    runIntroOnce()
    return () => {
      cancelled = true
    }
  }, [globeReady, alumni.length, onIntroDone])

  // One-time scene/material configuration (lights, specular map).
  useEffect(() => {
    if (!globeReady) return
    if (sceneConfiguredRef.current) return // StrictMode-safe
    sceneConfiguredRef.current = true

    const api = globeRef.current
    if (!api) return

    // Lighting & Animated Starfield
    const scene = api.scene?.()
    if (scene) {
      scene.children
        .filter((o) => o?.userData?.__gcLight)
        .forEach((o) => scene.remove(o))

      // 1. Dynamic Starfield
      const starGeometry = new THREE.BufferGeometry()
      const starMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.8,
        transparent: true,
        opacity: 0.5,
        sizeAttenuation: true,
      })

      const starVertices = []
      for (let i = 0; i < 8000; i++) {
        const x = (Math.random() - 0.5) * 2000
        const y = (Math.random() - 0.5) * 2000
        const z = (Math.random() - 0.5) * 2000
        starVertices.push(x, y, z)
      }

      starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3))
      const stars = new THREE.Points(starGeometry, starMaterial)
      stars.userData.__gcLight = true
      scene.add(stars)

      // Starfield rotation loop
      let starFrame
      const rotateStars = () => {
        stars.rotation.y += 0.00012
        stars.rotation.x += 0.00006
        starFrame = requestAnimationFrame(rotateStars)
      }
      rotateStars()

      // 2. Space Lighting
      const ambient = new THREE.AmbientLight(0xffffff, 0.4)
      ambient.userData.__gcLight = true
      scene.add(ambient)

      const sun = new THREE.DirectionalLight(0xffffff, 2.0)
      sun.position.set(5, 3, 5)
      sun.userData.__gcLight = true
      scene.add(sun)

      return () => {
        if (starFrame) cancelAnimationFrame(starFrame)
      }
    }

    // Specular highlights for oceans + terrain depth (Google-Earth-ish pop).
    const material = api.globeMaterial?.()
    if (material) {
      material.color = new THREE.Color('#ffffff')
      material.emissive = new THREE.Color('#000000')
      material.shininess = 35
      material.specular = new THREE.Color('#333333')
      material.bumpScale = 15

      const loader = new THREE.TextureLoader()
      loader.load(
        EARTH_SPEC,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace
          material.specularMap = tex
          material.needsUpdate = true
        },
        undefined,
        () => {},
      )
    }
  }, [globeReady])

  return (
    <div className="absolute inset-0 bg-black">
      <Suspense
        fallback={
          <div className="flex h-full w-full items-center justify-center bg-ieee-darkBg text-slate-200">
            Loading globe…
          </div>
        }
      >
        <Globe
          ref={globeRef}
          // Earth appearance (bright + realistic)
          globeImageUrl={EARTH_MAP}
          bumpImageUrl={EARTH_BUMP}
          // Atmosphere glow
          showAtmosphere
          atmosphereColor="#91c1ff"
          atmosphereAltitude={0.15}
          onGlobeReady={() => setGlobeReady(true)}
          onGlobeClick={() => {
            if (isAnimating) return
            setSelectedAlumni(null)
            const api = globeRef.current
            if (api) {
              const controls = api.controls?.()
              if (controls) {
                controls.autoRotate = true
              }
              // Reset view slightly when closing
              api.pointOfView({ altitude: 2.5 }, 1000)
            }
          }}
          // SOU Ripple
          ringsData={SOU_DATA}
          ringColor={() => "#00629b"}
          ringMaxRadius={2.5}
          ringPropagationSpeed={2}
          ringRepeatPeriod={1000}
          // Points (Gradual Reveal + Intelligent Styling)
          pointsData={alumniWithDensity.slice(0, pointsLimit)}
          pointLat="lat"
          pointLng="lng"
          pointColor={(d) => {
            if (d.linkedin === selectedAlumni?.linkedin) return '#00ffff'
            if (d.linkedin === hoveredAlumni?.linkedin) return '#00a3e0'
            return 'rgba(0, 98, 155, 0.85)'
          }}
          pointAltitude={0.01}
          pointRadius={(d) => {
            const isSelected = d.linkedin === selectedAlumni?.linkedin
            const isHovered = d.linkedin === hoveredAlumni?.linkedin
            
            // Base size from density (1-5 range)
            const baseSize = 0.12 + Math.min(d.density * 0.04, 0.4)
            
            // Apply pulse to all markers
            let size = baseSize * pulse
            
            // Scale up on hover/selection
            if (isSelected) size = 0.5
            else if (isHovered) size = size * 1.3
            
            return size
          }}
          pointLabel={(d) => `
            <div class="pointer-events-none rounded-xl border border-white/10 bg-slate-900/90 p-3 shadow-2xl backdrop-blur-md">
              <div class="flex flex-col gap-1">
                <div class="text-sm font-bold text-white">${d.name}</div>
                <div class="text-[10px] font-medium uppercase tracking-wider text-slate-400">${d.company || 'IEEE SOU SB'}</div>
                <div class="text-[9px] text-slate-500">${d.city}, ${d.country}</div>
              </div>
            </div>
          `}
          onPointHover={(point) => {
            if (isAnimating) return
            setHoveredAlumni(point)
            document.body.style.cursor = point ? 'pointer' : 'auto'
          }}
          onPointClick={(point) => {
            if (isAnimating) return
            setSelectedAlumni(point)
            
            const api = globeRef.current
            if (api) {
              // Smoothly move camera to point
              api.pointOfView({ lat: point.lat, lng: point.lng, altitude: 0.6 }, 1000)
              
              const controls = api.controls?.()
              if (controls) {
                controls.autoRotate = false
              }
            }
          }}
          enablePointerInteraction={!isAnimating}
        />
      </Suspense>

      {selectedAlumni ? (
        <AlumniCard data={selectedAlumni} onClose={() => setSelectedAlumni(null)} />
      ) : null}
    </div>
  )
}

