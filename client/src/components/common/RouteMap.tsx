import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { 
  Navigation, 
  Clock, 
  Maximize2, 
  Layers, 
  Mountain, 
  Satellite, 
  Map as MapIcon 
} from 'lucide-react';

interface RouteMapProps {
  originName: string;
  originLat: number;
  originLon: number;
  destName: string;
  destLat: number;
  destLon: number;
  distanceKm?: number;
  travelTimeHours?: number;
  commodity?: string;
  className?: string;
}

type MapStyle = 'terrain' | 'satellite' | 'streets';

export const RouteMap: React.FC<RouteMapProps> = ({
  originName,
  originLat,
  originLon,
  destName,
  destLat,
  destLon,
  distanceKm,
  travelTimeHours,
  commodity,
  className = 'h-80 w-full rounded-2xl overflow-hidden border border-slate-200'
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const currentTileLayerRef = useRef<L.TileLayer | null>(null);
  
  // Default to Google Maps Terrain with topographic contours and hillshading
  const [mapStyle, setMapStyle] = useState<MapStyle>('terrain');
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [actualDistance, setActualDistance] = useState<number | undefined>(distanceKm);
  const [actualDuration, setActualDuration] = useState<number | undefined>(travelTimeHours);

  const getTileLayer = (style: MapStyle): L.TileLayer => {
    switch (style) {
      case 'satellite':
        // Google Satellite Hybrid (Aerial photography + Roads + Labels)
        return L.tileLayer('https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
          subdomains: ['0', '1', '2', '3'],
          maxZoom: 20,
          minZoom: 5,
          attribution: '&copy; Google Maps'
        });
      case 'streets':
        // Google Standard Roadmap
        return L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
          subdomains: ['0', '1', '2', '3'],
          maxZoom: 20,
          minZoom: 5,
          attribution: '&copy; Google Maps'
        });
      case 'terrain':
      default:
        // Google Maps Terrain (Relief shading + Elevation contours + Roads)
        return L.tileLayer('https://mt{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}', {
          subdomains: ['0', '1', '2', '3'],
          maxZoom: 20,
          minZoom: 5,
          attribution: '&copy; Google Maps'
        });
    }
  };

  // Switch tile layer when style changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (currentTileLayerRef.current) {
      map.removeLayer(currentTileLayerRef.current);
    }

    const newLayer = getTileLayer(mapStyle);
    newLayer.addTo(map);
    currentTileLayerRef.current = newLayer;
  }, [mapStyle]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Clean up previous map instance
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Initialize Leaflet Map
    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      attributionControl: false,
      scrollWheelZoom: false
    });
    mapInstanceRef.current = map;

    // Set initial tile layer (Google Terrain)
    const initialTile = getTileLayer(mapStyle);
    initialTile.addTo(map);
    currentTileLayerRef.current = initialTile;

    // Custom High-Contrast SVG Origin Marker (Farmgate)
    const originIcon = L.divIcon({
      className: 'custom-origin-marker',
      html: `
        <div style="position: relative; display: flex; align-items: center; justify-content: center;">
          <div style="position: absolute; width: 42px; height: 42px; background-color: rgba(16, 185, 129, 0.4); border-radius: 50%; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
          <div style="background: linear-gradient(135deg, #064e3b, #059669); color: white; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2.5px solid white; box-shadow: 0 4px 12px rgba(0,0,0,0.5); font-size: 15px; z-index: 10;">
            🌾
          </div>
        </div>
      `,
      iconSize: [42, 42],
      iconAnchor: [21, 21]
    });

    // Custom High-Contrast SVG Destination Marker (APMC Mandi / Buyer Hub)
    const destIcon = L.divIcon({
      className: 'custom-dest-marker',
      html: `
        <div style="position: relative; display: flex; align-items: center; justify-content: center;">
          <div style="position: absolute; width: 42px; height: 42px; background-color: rgba(234, 88, 12, 0.4); border-radius: 50%; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
          <div style="background: linear-gradient(135deg, #7c2d12, #ea580c); color: white; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2.5px solid white; box-shadow: 0 4px 12px rgba(0,0,0,0.5); font-size: 15px; z-index: 10;">
            🏢
          </div>
        </div>
      `,
      iconSize: [42, 42],
      iconAnchor: [21, 21]
    });

    const originMarker = L.marker([originLat, originLon], { icon: originIcon }).addTo(map);
    originMarker.bindPopup(`
      <div style="font-family: inherit; padding: 4px;">
        <strong style="color: #064e3b; font-size: 12px;">🌾 Origin (Farmgate)</strong><br/>
        <span style="font-size: 11px; color: #334155;">${originName}</span>
      </div>
    `);

    const destMarker = L.marker([destLat, destLon], { icon: destIcon }).addTo(map);
    destMarker.bindPopup(`
      <div style="font-family: inherit; padding: 4px;">
        <strong style="color: #ea580c; font-size: 12px;">🏢 Destination Hub</strong><br/>
        <span style="font-size: 11px; color: #334155;">${destName}</span>
      </div>
    `);

    // Fetch REAL high-precision highway route geometry from OSRM
    setLoadingRoute(true);
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${originLon},${originLat};${destLon},${destLat}?overview=full&geometries=geojson`;

    fetch(osrmUrl)
      .then(res => res.json())
      .then(data => {
        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
          const route = data.routes[0];
          const coordinates: [number, number][] = route.geometry.coordinates.map(
            (coord: [number, number]) => [coord[1], coord[0]]
          );

          if (route.distance) {
            const distKm = Math.round(route.distance / 100) / 10;
            setActualDistance(distKm);

            // Realistic commercial agricultural freight transit speed in Indian conditions:
            // - Local/urban mandi corridor (<= 35 km): ~26 km/h (city entry, toll nakas, mandi gates)
            // - District & state highways (35 - 100 km): ~32 km/h
            // - Long-haul highways (> 100 km): ~40 km/h (speed-governed loaded freight)
            const freightSpeedKmH = distKm <= 35 ? 26 : distKm <= 100 ? 32 : 40;
            const freightHours = Math.round((distKm / freightSpeedKmH) * 10) / 10;
            setActualDuration(freightHours);
          }

          // Triple-layered polyline for high contrast across terrain & satellite
          // Layer 1: Outer dark casing
          L.polyline(coordinates, {
            color: '#0f172a',
            weight: 8,
            opacity: 0.8,
            lineJoin: 'round',
            lineCap: 'round'
          }).addTo(map);

          // Layer 2: White outline glow
          L.polyline(coordinates, {
            color: '#ffffff',
            weight: 6,
            opacity: 0.9,
            lineJoin: 'round',
            lineCap: 'round'
          }).addTo(map);

          // Layer 3: Vibrant Emerald highway core
          L.polyline(coordinates, {
            color: '#059669',
            weight: 3.5,
            opacity: 1,
            lineJoin: 'round',
            lineCap: 'round'
          }).addTo(map);

          // Auto-fit bounds
          const polylineBounds = L.latLngBounds(coordinates);
          map.fitBounds(polylineBounds, { padding: [55, 55] });
        } else {
          fallbackCurve();
        }
      })
      .catch(() => {
        fallbackCurve();
      })
      .finally(() => {
        setLoadingRoute(false);
      });

    const fallbackCurve = () => {
      const midLat = (originLat + destLat) / 2 + (destLon - originLon) * 0.05;
      const midLon = (originLon + destLon) / 2 - (destLat - originLat) * 0.05;
      const points: [number, number][] = [
        [originLat, originLon],
        [midLat, midLon],
        [destLat, destLon]
      ];

      L.polyline(points, {
        color: '#0f172a',
        weight: 6,
        opacity: 0.7
      }).addTo(map);

      L.polyline(points, {
        color: '#059669',
        weight: 4,
        dashArray: '8, 8',
        opacity: 1
      }).addTo(map);

      const bounds = L.latLngBounds([[originLat, originLon], [destLat, destLon]]);
      map.fitBounds(bounds, { padding: [50, 50] });
    };

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [originLat, originLon, destLat, destLon, originName, destName]);

  const handleResetZoom = () => {
    if (mapInstanceRef.current) {
      const bounds = L.latLngBounds([[originLat, originLon], [destLat, destLon]]);
      mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  };

  return (
    <div className="relative shadow-md rounded-2xl overflow-hidden group">
      {/* Route Map Canvas */}
      <div ref={mapContainerRef} className={className} />

      {/* Floating Route Info Header Badge */}
      <div className="absolute top-3 left-3 z-[400] bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl px-4 py-2.5 shadow-lg flex items-center gap-3 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-slate-900">
          <Navigation className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span className="truncate max-w-[150px] sm:max-w-none font-extrabold">{originName.split(' ')[0]} ➔ {destName.split(' ')[0]}</span>
        </div>

        <div className="flex items-center gap-2.5 pl-2.5 border-l border-slate-200 text-slate-700 font-semibold">
          {actualDistance !== undefined && (
            <span className="font-extrabold text-agri-950 bg-slate-100 px-2 py-0.5 rounded-md">
              {actualDistance} km
            </span>
          )}
          {actualDuration !== undefined && (
            <span className="flex items-center gap-1 text-emerald-900 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-bold">
              <Clock className="w-3 h-3" />
              <span>{actualDuration}h transit</span>
            </span>
          )}
        </div>
      </div>

      {/* Google Maps Layer Switcher Control (Top-Right) */}
      <div className="absolute top-3 right-3 z-[400] bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl p-1 shadow-lg flex items-center gap-1 text-xs">
        <button
          onClick={() => setMapStyle('terrain')}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bold transition-all ${
            mapStyle === 'terrain'
              ? 'bg-agri-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
          title="Google Terrain (Relief & Mountain Elevation)"
        >
          <Mountain className="w-3.5 h-3.5" />
          <span>Terrain</span>
        </button>

        <button
          onClick={() => setMapStyle('satellite')}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bold transition-all ${
            mapStyle === 'satellite'
              ? 'bg-agri-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
          title="Google Satellite Hybrid (Aerial Photography + Roads)"
        >
          <Satellite className="w-3.5 h-3.5" />
          <span>Satellite</span>
        </button>

        <button
          onClick={() => setMapStyle('streets')}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bold transition-all ${
            mapStyle === 'streets'
              ? 'bg-agri-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
          title="Google Roadmap"
        >
          <MapIcon className="w-3.5 h-3.5" />
          <span>Roadmap</span>
        </button>
      </div>

      {/* Controls Overlay (Reset View & Google Maps Indicator) */}
      <div className="absolute bottom-2.5 right-2.5 z-[400] flex items-center gap-2">
        <button
          onClick={handleResetZoom}
          className="bg-white/95 hover:bg-white text-slate-700 hover:text-slate-950 p-1.5 rounded-lg shadow border border-slate-200 text-[11px] font-bold flex items-center gap-1 transition-all"
          title="Reset Map Bounds"
        >
          <Maximize2 className="w-3 h-3 text-slate-500" />
          <span className="hidden sm:inline">Fit Route</span>
        </button>

        <div className="bg-slate-900/85 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-1 rounded-lg shadow border border-slate-700/50 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>Google {mapStyle === 'terrain' ? 'Terrain Elevation' : mapStyle === 'satellite' ? 'Satellite Hybrid' : 'Roadmap'} • OSRM GPS</span>
        </div>
      </div>
    </div>
  );
};
