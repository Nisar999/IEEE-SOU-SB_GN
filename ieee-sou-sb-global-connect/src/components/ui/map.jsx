import * as React from "react"
import { Map as MapGL, Marker, Popup } from "react-map-gl/maplibre"
import { cn } from "@/lib/utils"

const MapContext = React.createContext(null)

export const Map = React.forwardRef(({ children, className, center, zoom, initialViewState, ...props }, ref) => {
  const [internalViewState, setInternalViewState] = React.useState({
    longitude: center?.[0] ?? initialViewState?.longitude ?? 0,
    latitude: center?.[1] ?? initialViewState?.latitude ?? 0,
    zoom: zoom ?? initialViewState?.zoom ?? 1,
    pitch: initialViewState?.pitch ?? 0,
    bearing: initialViewState?.bearing ?? 0,
  })

  return (
    <MapContext.Provider value={{ viewState: internalViewState, setViewState: setInternalViewState }}>
      <MapGL
        ref={ref}
        {...internalViewState}
        onMove={(evt) => setInternalViewState(evt.viewState)}
        mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
        className={cn("h-full w-full", className)}
        style={{ ...props.style, background: 'transparent' }}
        {...props}
      >
        {children}
      </MapGL>
    </MapContext.Provider>
  )
})
Map.displayName = "Map"

const MarkerContext = React.createContext(null)

export function MapMarker({ children, longitude, latitude, showPopup: controlledShowPopup, setShowPopup: controlledSetShowPopup, ...props }) {
  const [internalShowPopup, setInternalShowPopup] = React.useState(false)
  
  const showPopup = controlledShowPopup !== undefined ? controlledShowPopup : internalShowPopup
  const setShowPopup = controlledSetShowPopup !== undefined ? controlledSetShowPopup : setInternalShowPopup

  return (
    <MarkerContext.Provider value={{ showPopup, setShowPopup, longitude, latitude }}>
      <Marker
        longitude={longitude}
        latitude={latitude}
        anchor="bottom"
        {...props}
      >
        <div 
          onClick={(e) => {
            e.stopPropagation()
            if (props.onClick) props.onClick(e)
            setShowPopup(true)
          }} 
          className="relative cursor-pointer"
        >
          {React.Children.map(children, child => 
            child.type === MarkerPopup ? null : child
          )}
        </div>
      </Marker>
      {showPopup && React.Children.map(children, child => 
        child.type === MarkerPopup ? child : null
      )}
    </MarkerContext.Provider>
  )
}

export function MarkerContent({ children, className }) {
  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      {children}
    </div>
  )
}

export function MarkerLabel({ children, className, position = "bottom" }) {
  return (
    <span
      className={cn(
        "bg-background/80 text-foreground rounded px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap shadow-sm backdrop-blur-sm border border-white/10",
        position === "bottom" ? "mt-1" : "mb-1 order-first",
        className
      )}
    >
      {children}
    </span>
  )
}

export function MarkerPopup({ children, className, ...props }) {
  const context = React.useContext(MarkerContext)
  if (!context) return null
  const { showPopup, setShowPopup, longitude, latitude } = context

  if (!showPopup) return null

  return (
    <Popup
      longitude={longitude}
      latitude={latitude}
      anchor="bottom"
      onClose={() => setShowPopup(false)}
      closeButton={false}
      className={cn("z-50 rich-popup", className)}
      offset={props.offset ?? 20}
      maxWidth="none"
      {...props}
    >
      <div className="bg-background text-foreground overflow-hidden rounded-lg shadow-xl ring-1 ring-white/10 ring-inset">
        {children}
      </div>
    </Popup>
  )
}
