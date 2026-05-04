import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import { NavigationControl, GeolocateControl, Source, Layer, Marker } from 'react-map-gl/maplibre'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Map, MapMarker, MarkerContent, MarkerLabel, MarkerPopup } from '@/components/ui/map'
import { Button } from '@/components/ui/button'
import { ExternalLink, Building2, MapPin } from 'lucide-react'
import AlumniCard from '../AlumniCard.jsx'
import { motion, AnimatePresence } from 'framer-motion'
import greatCircle from '@turf/great-circle'

const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
const SOU_COORDS = [72.5936, 23.1077] // [lng, lat] SOU Ahmedabad

// Dash array sequence for animated arcs
const dashArraySequence = [
  [0, 4, 3],
  [0.5, 4, 2.5],
  [1, 4, 2],
  [1.5, 4, 1.5],
  [2, 4, 1],
  [2.5, 4, 0.5],
  [3, 4, 0],
  [0, 0, 3, 4, 0],
  [0, 0.5, 3, 4],
  [0, 1, 3, 4],
  [0, 1.5, 3, 4],
  [0, 2, 3, 4],
  [0, 2.5, 3, 4],
  [0, 3, 3, 4],
  [0, 3.5, 3, 4],
]

const AlumniMarker = React.memo(({ a, index, isSelected, isHovered, phase, onSelect, onHover, onClearHover, mapRef, stopRotation }) => {
  const lng = Number(a.lng) || 0
  const lat = Number(a.lat) || 0
  if (lng === 0 && lat === 0) return null

  const delay = Math.min(index * 0.05, 2)
  const leaveTimerRef = useRef(null)
  const [isPopupHovered, setIsPopupHovered] = useState(false)

  const handleMouseEnter = () => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current)
      leaveTimerRef.current = null
    }
    if (phase === 'interactive') onHover(a)
  }

  const handleMouseLeave = () => {
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current)
    leaveTimerRef.current = setTimeout(() => {
      onClearHover(a.id)
    }, 1200) // Increased grace period for more stable transition
  }

  const handlePopupEnter = () => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current)
      leaveTimerRef.current = null
    }
    setIsPopupHovered(true)
  }

  const handlePopupLeave = () => {
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current)
    leaveTimerRef.current = setTimeout(() => {
      onClearHover(a.id)
      setIsPopupHovered(false)
    }, 1200)
  }

  // Show popup if hovered (dot or popup itself) AND not currently showing the full card
  const showPopup = (isHovered || isPopupHovered) && !isSelected

  return (
    <MapMarker
      longitude={lng}
      latitude={lat}
      showPopup={showPopup}
      setShowPopup={() => { }} // Managed by hover
      onClick={(e) => {
        if (phase === 'interactive') {
          stopRotation()
          onSelect(a) // Restored click-to-open
          if (mapRef.current) {
            mapRef.current.flyTo({
              center: [lng, lat],
              zoom: 8,
              duration: 1500,
              essential: true
            })
          }
        }
      }}
    >
      <MarkerContent>
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay, type: 'spring' }}
          className={`relative flex items-center justify-center cursor-pointer transition-all duration-300 ${isSelected || isHovered ? 'z-40' : 'z-10'
            }`}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <div
            className={`rounded-full border border-white/70 shadow-[0_0_12px_rgba(59,130,246,0.8)] transition-all duration-300 ${isSelected
              ? 'bg-white h-4 w-4 shadow-[0_0_20px_rgba(255,255,255,1)]'
              : isHovered
                ? 'bg-[#00ffee] h-3 w-3 shadow-[0_0_15px_rgba(0,255,238,0.8)]'
                : 'bg-[#3b82f6] h-1.5 w-1.5 opacity-80'
              }`}
          />
        </motion.div>
        {isHovered && <MarkerLabel>{a.name}</MarkerLabel>}
      </MarkerContent>

      <MarkerPopup className="rich-popup w-72" offset={5}>
        <div 
          onMouseEnter={handlePopupEnter}
          onMouseLeave={handlePopupLeave}
          className="pb-2" // Create a transparent bridge at the bottom to catch cursor
        >
          <div className="bg-[#0a192f]/95 backdrop-blur-md overflow-hidden rounded-xl border border-white/10 shadow-2xl">
            <div className="relative h-28 overflow-hidden">
              {a.profilePhoto ? (
                <img
                  src={a.profilePhoto}
                  alt={a.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0a192f] to-[#1e293b]">
                  <span className="text-3xl font-bold text-white/20">
                    {a.name.charAt(0)}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a192f] via-[#0a192f]/40 to-transparent" />
            </div>

            <div className="space-y-3 p-4">
              <div>
                <p className="text-[#00ffee] pb-0.5 text-[10px] font-bold tracking-widest uppercase">
                  Class of {a.graduationYear} • {a.branch}
                </p>
                <h3 className="text-lg font-bold text-white leading-tight">
                  {a.name}
                </h3>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <Building2 className="size-3.5 text-slate-500" />
                  <span className="truncate">{a.role} at {a.company}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <MapPin className="size-3.5 text-slate-500" />
                  <span>{a.city ? `${a.city}, ` : ''}{a.country}</span>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  size="sm"
                  className="flex-1 bg-[#3b82f6] hover:bg-[#2563eb] text-white border-none"
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelect(a)
                  }}
                >
                  View More
                </Button>
                {a.linkedin && (
                  <Button
                    size="icon-sm"
                    variant="outline"
                    className="border-white/10 hover:bg-white/5 text-white"
                    onClick={(e) => {
                      e.stopPropagation()
                      window.open(a.linkedin, '_blank')
                    }}
                  >
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </MarkerPopup>
    </MapMarker>
  )
})

export default function MapView({ 
  alumni = [], 
  onIntroDone, 
  selectedAlumni: externalSelectedAlumni,
  onSelect: externalOnSelect
}) {
  const mapRef = useRef()
  const [selectedAlumni, setSelectedAlumni] = useState(externalSelectedAlumni || null)
  const selectedAlumniRef = useRef(externalSelectedAlumni || null) // Mirror ref to avoid stale closures
  const [hoveredAlumni, setHoveredAlumni] = useState(null)

  const onHover = useCallback((a) => {
    setHoveredAlumni(a)
  }, [])

  const onClearHover = useCallback((id) => {
    setHoveredAlumni(prev => prev?.id === id ? null : prev)
  }, [])

  // Cinematic phases — tracked both as state (for rendering) and ref (for animation callbacks)
  const [phase, setPhase] = useState('starting') // starting -> rotating -> revealing -> interactive
  const phaseRef = useRef('starting')

  const [showMarkers, setShowMarkers] = useState(false)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [arcVisible, setArcVisible] = useState(false)
  const [selectedArcId, setSelectedArcId] = useState(null)

  // Rotation refs — all managed outside React state to prevent crashes
  const rotationFrameRef = useRef(null)
  const isIdleRef = useRef(false)
  const idleTimerRef = useRef(null)
  const lastRotationTimeRef = useRef(0)

  const setPhaseSync = useCallback((p) => {
    phaseRef.current = p
    setPhase(p)
  }, [])

  // ─── 1. Cinematic Intro Sequence ───────────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return
    const map = mapRef.current.getMap()

    map.dragPan.disable()
    map.scrollZoom.disable()
    map.doubleClickZoom.disable()
    map.touchZoomRotate.disable()
    map.dragRotate.disable()
    map.keyboard.disable()

    // Phase 1: Fly to SOU
    const t1 = setTimeout(() => {
      setPhaseSync('rotating')
      map.flyTo({
        center: SOU_COORDS,
        zoom: 2.2,
        pitch: 45,
        bearing: 0,
        speed: 0.25,
        curve: 1.2,
        easing: (t) => t * (2 - t),
      })
    }, 500)

    // Phase 2: Show markers & arcs
    const t2 = setTimeout(() => {
      setPhaseSync('revealing')
      setShowMarkers(true)
      setArcVisible(true)
      if (onIntroDone) onIntroDone()
    }, 4500)

    // Phase 3: Go fully interactive + start rotation
    const t3 = setTimeout(() => {
      setPhaseSync('interactive')

      map.dragPan.enable()
      map.scrollZoom.enable()
      map.doubleClickZoom.enable()
      map.touchZoomRotate.enable()
      map.dragRotate.enable()
      map.keyboard.enable()

      // Start idle rotation directly (no state needed)
      startRotation()
    }, 7000)

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapLoaded])

  // ─── 2. Rotation Engine (pure ref-based, no React state) ──────────────────
  const startRotation = useCallback(() => {
    isIdleRef.current = true
    lastRotationTimeRef.current = 0

    const tick = (time) => {
      rotationFrameRef.current = requestAnimationFrame(tick)

      if (!isIdleRef.current || !mapRef.current) return
      const map = mapRef.current.getMap()
      if (!map || map.isDragging()) {
        lastRotationTimeRef.current = 0
        return
      }

      if (lastRotationTimeRef.current === 0) {
        lastRotationTimeRef.current = time
        return
      }

      const dt = time - lastRotationTimeRef.current
      if (dt > 0) {
        const center = map.getCenter()
        const newLng = center.lng - (360 / 120000) * dt // 1 full rotation per 120s
        map.setCenter([newLng, center.lat])
        lastRotationTimeRef.current = time
      }
    }

    if (rotationFrameRef.current) cancelAnimationFrame(rotationFrameRef.current)
    rotationFrameRef.current = requestAnimationFrame(tick)
  }, [])

  const stopRotation = useCallback(() => {
    isIdleRef.current = false
    lastRotationTimeRef.current = 0
  }, [])

  // Cleanup rotation on unmount
  useEffect(() => {
    return () => {
      if (rotationFrameRef.current) cancelAnimationFrame(rotationFrameRef.current)
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
    }
  }, [])

  // ─── 3. Idle Detection ────────────────────────────────────────────────────
  const resetIdleTimer = useCallback(() => {
    stopRotation()
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
    if (phaseRef.current === 'interactive') {
      idleTimerRef.current = setTimeout(() => {
        // Use ref (not state) to avoid stale closure
        if (!selectedAlumniRef.current) startRotation()
      }, 2000)
    }
  }, [stopRotation, startRotation])

  // ─── 4. Animated Arcs ─────────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== 'revealing' && phase !== 'interactive') return
    let step = 0
    let animFrameId
    let timeoutId

    const animateDash = () => {
      try {
        const map = mapRef.current?.getMap()
        if (map && map.getLayer('arcs-layer')) {
          step = (step + 1) % dashArraySequence.length
          map.setPaintProperty('arcs-layer', 'line-dasharray', dashArraySequence[step])
        }
      } catch (_) { /* layer may not exist yet */ }
      timeoutId = setTimeout(() => {
        animFrameId = requestAnimationFrame(animateDash)
      }, 50)
    }
    animateDash()

    return () => {
      clearTimeout(timeoutId)
      cancelAnimationFrame(animFrameId)
    }
  }, [phase])

  // Update selected arc state when selection changes
  useEffect(() => {
    setSelectedArcId(selectedAlumni?.id || null)
  }, [selectedAlumni])

  // Animate selected arc highlight via imperative paint (only color & width, not opacity)
  useEffect(() => {
    try {
      const map = mapRef.current?.getMap()
      if (!map || !map.getLayer('arcs-layer')) return
      const selectedId = selectedAlumni?.id || '__none__'
      map.setPaintProperty('arcs-layer', 'line-color', [
        'case', ['==', ['get', 'id'], selectedId], '#00ffee', '#3b82f6',
      ])
      map.setPaintProperty('arcs-layer', 'line-width', [
        'case', ['==', ['get', 'id'], selectedId], 2.5, 1.2,
      ])
    } catch (_) { /* safe to ignore */ }
  }, [selectedAlumni])

  // ─── 5. Arcs GeoJSON ──────────────────────────────────────────────────────
  const arcsGeoJSON = useMemo(() => {
    const features = alumni.slice(0, 75).map((a) => {
      const lng = Number(a.lng) || 0
      const lat = Number(a.lat) || 0
      if (lng === 0 && lat === 0) return null
      try {
        const route = greatCircle(SOU_COORDS, [lng, lat], { npoints: 100 })
        return { type: 'Feature', properties: { id: a.id }, geometry: route.geometry }
      } catch (_) { return null }
    }).filter(Boolean)
    return { type: 'FeatureCollection', features }
  }, [alumni])

  // ─── 6. Interactions ──────────────────────────────────────────────────────
  const handleSelect = useCallback((a) => {
    if (!a || selectedAlumni?.id === a.id) {
      selectedAlumniRef.current = null
      setSelectedAlumni(null)
      mapRef.current?.getMap()?.flyTo({
        center: SOU_COORDS,
        zoom: 2.2,
        pitch: 45,
        speed: 1.2,
        curve: 1.2,
        easing: (t) => t * (2 - t),
      })
      // Resume rotation after closing card
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
      if (phaseRef.current === 'interactive') {
        idleTimerRef.current = setTimeout(() => startRotation(), 2000)
      }
    } else {
      selectedAlumniRef.current = a
      setSelectedAlumni(a)
      stopRotation() // Pause rotation when viewing a card
      const lng = Number(a.lng) || 0
      const lat = Number(a.lat) || 0
      mapRef.current?.getMap()?.flyTo({
        center: [lng, lat],
        zoom: 8,
        pitch: 50,
        bearing: 15,
        speed: 1.2,
        curve: 1.4,
        essential: true,
        easing: (t) => t * (2 - t),
      })
    }
    
    if (externalOnSelect) {
      externalOnSelect(a)
    }
  }, [selectedAlumni, startRotation, stopRotation, externalOnSelect])

  // Sync external selection
  useEffect(() => {
    if (externalSelectedAlumni !== undefined && externalSelectedAlumni?.id !== selectedAlumni?.id) {
      handleSelect(externalSelectedAlumni)
    }
  }, [externalSelectedAlumni, handleSelect, selectedAlumni?.id])

  const handleMapClick = useCallback(() => {
    if (selectedAlumni) handleSelect(null)
  }, [selectedAlumni, handleSelect])

  // ─── 7. Markers ───────────────────────────────────────────────────────────
  const markers = useMemo(() => {
    if (!showMarkers) return null
    return alumni.map((a, i) => (
      <AlumniMarker
        key={a.id}
        a={a}
        index={i}
        isSelected={selectedAlumni?.id === a.id}
        isHovered={hoveredAlumni?.id === a.id}
        phase={phase}
        onSelect={handleSelect}
        onHover={onHover}
        onClearHover={onClearHover}
        mapRef={mapRef}
        stopRotation={stopRotation}
      />
    ))
  }, [alumni, selectedAlumni?.id, hoveredAlumni?.id, phase, showMarkers, handleSelect, onHover, onClearHover, stopRotation])


  // ─── 8. Render ────────────────────────────────────────────────────────────
  return (
    <div
      className="absolute inset-0 bg-[#030712] overflow-hidden"
      onMouseMove={resetIdleTimer}
      onTouchStart={resetIdleTimer}
      onWheel={resetIdleTimer}
    >
      {/* Space Fabric Background */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Animated Grid / Fabric of Space */}
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage: `linear-gradient(rgba(59, 130, 246, 0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(59, 130, 246, 0.3) 1px, transparent 1px)`,
            backgroundSize: '100px 100px',
            maskImage: 'radial-gradient(circle at 50% 50%, black 30%, transparent 70%)',
            perspective: '1000px',
            transform: 'rotateX(60deg) scale(2)',
            transformOrigin: 'center center',
            height: '200%',
            top: '-50%'
          }}
        />

        {/* Twinkling Stars */}
        <div className="absolute inset-0">
          {[...Array(100)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: Math.random() }}
              animate={{ opacity: [0.1, 0.7, 0.1] }}
              transition={{
                duration: 2 + Math.random() * 8,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="absolute rounded-full bg-white"
              style={{
                width: Math.random() * 2 + 'px',
                height: Math.random() * 2 + 'px',
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                boxShadow: '0 0 10px rgba(255, 255, 255, 0.5)'
              }}
            />
          ))}
        </div>

        {/* Ambient Cosmic Glows */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(29,78,216,0.1)_0%,transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_70%,rgba(147,51,234,0.08)_0%,transparent_50%)]" />
      </div>
      {/* Background Text — emerges from behind globe */}
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none select-none">
        <motion.div
          initial={{ y: 500, opacity: 0 }}
          animate={phase === 'interactive' || phase === 'revealing'
            ? { y: -100, opacity: 0.3 }
            : { y: 500, opacity: 0 }}
          transition={{ duration: 4, ease: [0.16, 1, 0.3, 1], delay: 1 }}
          className="text-[12vw] font-black text-white tracking-tighter whitespace-nowrap"
        >
          GLOBAL CONNECT
        </motion.div>
      </div>

      <Map
        ref={mapRef}
        initialViewState={{
          longitude: SOU_COORDS[0],
          latitude: SOU_COORDS[1],
          zoom: 0.5,
          pitch: 0,
          bearing: 0,
        }}
        mapStyle={MAP_STYLE}
        style={{ width: '100%', height: '100%' }}
        onClick={handleMapClick}
        onLoad={() => setMapLoaded(true)}
        minZoom={1}
        maxZoom={18}
        renderWorldCopies={false}
        projection="globe"
        attributionControl={false}
      >
        <GeolocateControl 
          position="bottom-right" 
          style={{ 
            backgroundColor: '#030712', 
            borderRadius: '12px',
            border: '1px solid rgba(255,255,255,0.1)',
            padding: '4px'
          }}
        />
        
        {/* L-Shaped Navigation Controls at Bottom Left */}
        {/* L-Shaped Navigation Controls at Bottom Left */}
        <div className="absolute left-4 bottom-24 md:left-6 md:bottom-4 z-10 flex flex-col items-start gap-0">
          {/* Top segment: Reset */}
          <div className="rounded-t-2xl border-t border-l border-r border-white/10 bg-[#030712]/40 shadow-2xl backdrop-blur-xl p-1 pb-0">
            <button
              onClick={() => handleSelect(null)}
              className="flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-xl transition-all hover:bg-white/5 active:scale-90 group"
              title="Reset View"
            >
              <svg 
                className="h-4 w-4 md:h-5 md:w-5 text-white/70 group-hover:text-white transition-colors" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
          
          {/* Bottom segment: Zoom In & Out */}
          <div className="flex items-center rounded-b-2xl rounded-tr-2xl border border-white/10 bg-[#030712]/40 shadow-2xl backdrop-blur-xl p-1 overflow-hidden">
            <button
              onClick={() => mapRef.current?.getMap()?.zoomIn()}
              className="flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-xl transition-colors hover:bg-white/5 active:scale-95"
              title="Zoom In"
            >
              <svg className="h-4 w-4 md:h-5 md:w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </button>
            <div className="h-4 w-[1px] bg-white/10 mx-0.5"></div>
            <button
              onClick={() => mapRef.current?.getMap()?.zoomOut()}
              className="flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-xl transition-colors hover:bg-white/5 active:scale-95"
              title="Zoom Out"
            >
              <svg className="h-4 w-4 md:h-5 md:w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
            </button>
          </div>
        </div>

        {/* Arcs */}
        <Source id="arcs" type="geojson" data={arcsGeoJSON}>
          <Layer
            id="arcs-layer"
            type="line"
            paint={{
              'line-color': '#3b82f6',
              'line-width': 1.2,
              'line-opacity': arcVisible ? 0.5 : 0,
              'line-dasharray': [2, 2],
            }}
          />
        </Source>

        {/* SOU Hub Marker — stable key so it never re-mounts */}
        {showMarkers && (
          <Marker key="sou-hub" longitude={SOU_COORDS[0]} latitude={SOU_COORDS[1]} anchor="center">
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, type: 'spring' }}
              className="flex flex-col items-center pointer-events-none relative"
            >
              {/* Breathing ring */}
              <motion.div
                animate={{ scale: [1, 1.8, 1], opacity: [0.6, 0, 0.6] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute h-6 w-6 md:h-8 md:w-8 rounded-full border border-[#00ffee] bg-[#00ffee]/20 shadow-[0_0_20px_rgba(0,255,238,0.5)]"
              />
              {/* Core dot */}
              <div className="relative z-10 h-2.5 w-2.5 md:h-3.5 md:w-3.5 rounded-full border-2 border-[#030712] bg-[#00ffee] shadow-[0_0_15px_rgba(0,255,238,1)]" />
              <span className="absolute top-4 md:top-5 mt-1 whitespace-nowrap text-[9px] md:text-[11px] font-extrabold tracking-widest text-white/95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] uppercase">
                Silver Oak University
              </span>
            </motion.div>
          </Marker>
        )}

        {/* Alumni Markers */}
        {markers}
      </Map>

      {/* Alumni Card Overlay */}
      <AnimatePresence>
        {selectedAlumni && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 pointer-events-none z-50"
          >
            <AlumniCard data={selectedAlumni} onClose={() => handleSelect(null)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
