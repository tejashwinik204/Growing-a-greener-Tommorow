import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useMap,
  useAdvancedMarkerRef
} from '@vis.gl/react-google-maps';
import {
  Compass,
  Layers,
  Sprout,
  LocateFixed,
  Maximize2,
  ExternalLink
} from 'lucide-react';
import { Plant, PlantCategory, Language, HealthStatus } from '../types';
import { PLANT_CATEGORY_ORDER } from '../data/plantCategories';
import { PlantCategoryIcon } from '../components/PlantCategoryIcon';
import { translations, formatTranslation } from '../i18n/translations';
import { GoogleMapsWrapper } from '../components/GoogleMapsWrapper';
import { PlaceSearchBox, SelectedPlaceResult } from '../components/PlaceSearchBox';

interface PlantationMapViewProps {
  plants: Plant[];
  language: Language;
  onSelectPlant: (plant: Plant) => void;
  onOpenAddPlant?: () => void;
}

interface PositionedPlant {
  plant: Plant;
  displayLat: number;
  displayLng: number;
}

interface PlantMarkerItemProps {
  item: PositionedPlant;
  isSelected: boolean;
  language: Language;
  getMarkerColor: (status: HealthStatus) => string;
  getHealthLabel: (status: HealthStatus) => string;
  onSelectMarker: (plant: Plant | null) => void;
  onOpenDetails: (plant: Plant) => void;
}

const PlantMarkerItem: React.FC<PlantMarkerItemProps> = ({
  item,
  isSelected,
  language,
  getMarkerColor,
  getHealthLabel,
  onSelectMarker,
  onOpenDetails
}) => {
  const { plant, displayLat, displayLng } = item;
  const t = translations[language];
  const [markerRef, marker] = useAdvancedMarkerRef();
  const catLoc = t.categories[plant.plantCategory || 'tree'];

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: displayLat, lng: displayLng }}
        onClick={() => onSelectMarker(plant)}
        title={`${plant.id} · ${catLoc.label} · ${plant.species}`}
        zIndex={isSelected ? 50 : plant.healthStatus === 'critical' ? 30 : 10}
      >
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-full border-2 shadow-lg cursor-pointer transition-transform hover:scale-115 ${getMarkerColor(
            plant.healthStatus
          )} ${isSelected ? 'scale-125 ring-4 ring-white/80' : ''}`}
        >
          <PlantCategoryIcon category={plant.plantCategory} className="h-4 w-4" />
        </div>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={290}
          onCloseClick={() => onSelectMarker(null)}
        >
          <div className="p-1 text-slate-900 min-w-[230px]">
            <div className="flex items-start gap-2.5">
              <img
                src={plant.photoUrl}
                alt={plant.species}
                className="h-12 w-12 rounded-lg object-cover border border-slate-200 shrink-0"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 text-[10px]">
                  <span className="font-mono font-bold text-emerald-700">{plant.id}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-semibold text-slate-700">{catLoc.label}</span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 truncate">{plant.species}</h4>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-600">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      plant.healthStatus === 'healthy'
                        ? 'bg-emerald-500'
                        : plant.healthStatus === 'attention'
                        ? 'bg-amber-400'
                        : plant.healthStatus === 'critical'
                        ? 'bg-rose-500'
                        : 'bg-sky-500'
                    }`}
                  />
                  <span>{getHealthLabel(plant.healthStatus)}</span>
                </div>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2 text-[11px]">
              <div>
                <span className="text-slate-500 text-[10px] block">{t.map.height}</span>
                <span className="font-mono font-bold">{plant.heightCm} cm</span>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] block">{t.map.soilMoisture}</span>
                <span className="font-mono font-bold text-emerald-700">{plant.soilMoisturePct}%</span>
              </div>
            </div>

            {plant.locationLabel && (
              <p className="mt-1.5 text-[10px] text-slate-600 line-clamp-1">
                {plant.locationLabel} ({plant.coordinates.lat.toFixed(4)}°, {plant.coordinates.lng.toFixed(4)}°)
              </p>
            )}

            <div className="mt-2.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenDetails(plant)}
                className="flex-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-center text-[11px] font-semibold text-white hover:bg-emerald-600 transition-colors"
              >
                {t.map.openFullRecord}
              </button>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${plant.coordinates.lat},${plant.coordinates.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                title={t.map.openInGoogleMaps}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-700 hover:bg-slate-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface MapCameraControllerProps {
  targetViewport: {
    lat: number;
    lng: number;
    zoom?: number;
    bounds?: google.maps.LatLngBounds | null;
    nonce: number;
  } | null;
  fitNonce: number;
  plants: PositionedPlant[];
}

const MapCameraController: React.FC<MapCameraControllerProps> = ({
  targetViewport,
  fitNonce,
  plants
}) => {
  const map = useMap();
  const plantsRef = React.useRef(plants);
  plantsRef.current = plants;
  const targetViewportNonce = targetViewport?.nonce ?? 0;

  useEffect(() => {
    if (!map || !targetViewport || targetViewportNonce === 0) return;
    if (targetViewport.bounds) {
      map.fitBounds(targetViewport.bounds);
    } else {
      map.panTo({ lat: targetViewport.lat, lng: targetViewport.lng });
      if (targetViewport.zoom) {
        map.setZoom(targetViewport.zoom);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, targetViewportNonce]);

  useEffect(() => {
    const currentPlants = plantsRef.current;
    if (!map || fitNonce === 0 || currentPlants.length === 0) return;
    if (currentPlants.length === 1) {
      map.panTo({ lat: currentPlants[0].displayLat, lng: currentPlants[0].displayLng });
      map.setZoom(17);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    currentPlants.forEach((p) => bounds.extend({ lat: p.displayLat, lng: p.displayLng }));
    map.fitBounds(bounds, 64);
  }, [map, fitNonce]);

  return null;
};

export const PlantationMapView: React.FC<PlantationMapViewProps> = ({
  plants,
  language,
  onSelectPlant,
  onOpenAddPlant
}) => {
  const t = translations[language];

  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'all' | PlantCategory>('all');
  const [activeZoneFilter, setActiveZoneFilter] = useState<string>('all');
  const [activeStatusFilter, setActiveStatusFilter] = useState<string>('all');
  const [isSatellite, setIsSatellite] = useState<boolean>(true);
  const [inspectedMarker, setInspectedMarker] = useState<Plant | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [fitNonce, setFitNonce] = useState(0);
  const [targetViewport, setTargetViewport] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    bounds?: google.maps.LatLngBounds | null;
    nonce: number;
  } | null>(null);

  const visiblePlants = useMemo(
    () =>
      plants.filter((p) => {
        const resolvedCat: PlantCategory = p.plantCategory || 'tree';
        const matchesCategory = activeCategoryFilter === 'all' || resolvedCat === activeCategoryFilter;
        const matchesZone = activeZoneFilter === 'all' || p.zoneId === activeZoneFilter;
        const matchesStatus = activeStatusFilter === 'all' || p.healthStatus === activeStatusFilter;
        return matchesCategory && matchesZone && matchesStatus;
      }),
    [plants, activeCategoryFilter, activeZoneFilter, activeStatusFilter]
  );

  // Give identical coordinates a small visual spiral separation so every plant pin stays clickable
  const positionedPlants: PositionedPlant[] = useMemo(() => {
    const coordCount: Record<string, number> = {};
    return visiblePlants.map((plant) => {
      const rawLat = Number.isFinite(plant.coordinates?.lat) ? plant.coordinates.lat : 14.1652;
      const rawLng = Number.isFinite(plant.coordinates?.lng) ? plant.coordinates.lng : 77.8105;
      const key = `${rawLat.toFixed(6)},${rawLng.toFixed(6)}`;
      const indexAtSameCoord = coordCount[key] || 0;
      coordCount[key] = indexAtSameCoord + 1;

      if (indexAtSameCoord === 0) {
        return { plant, displayLat: rawLat, displayLng: rawLng };
      }
      const angle = indexAtSameCoord * 2.4;
      const radius = 0.000045 * Math.ceil(indexAtSameCoord / 4);
      return {
        plant,
        displayLat: rawLat + Math.sin(angle) * radius,
        displayLng: rawLng + Math.cos(angle) * radius
      };
    });
  }, [visiblePlants]);

  const baseLat = positionedPlants[0]?.displayLat || 14.1652;
  const baseLng = positionedPlants[0]?.displayLng || 77.8105;

  const getMarkerColor = (status: HealthStatus) => {
    switch (status) {
      case 'healthy':
        return 'bg-emerald-500 border-white text-emerald-950';
      case 'attention':
        return 'bg-amber-400 border-white text-amber-950';
      case 'critical':
        return 'bg-rose-500 border-white text-white animate-bounce';
      case 'newly_planted':
        return 'bg-sky-500 border-white text-white';
    }
  };

  const getHealthLabel = (status: HealthStatus) => {
    switch (status) {
      case 'healthy':
        return t.health.healthy;
      case 'attention':
        return t.health.attention;
      case 'critical':
        return t.health.critical;
      default:
        return t.health.newlyPlanted;
    }
  };

  const handlePlaceSelect = useCallback((place: SelectedPlaceResult) => {
    setGeoError(null);
    setTargetViewport({
      lat: place.lat,
      lng: place.lng,
      zoom: 16,
      bounds: place.viewport || null,
      nonce: Date.now()
    });
  }, []);

  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError(t.map.locationError);
      return;
    }
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setTargetViewport({
          ...coords,
          zoom: 17,
          nonce: Date.now()
        });
      },
      () => {
        setGeoError(t.map.locationError);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [t.map.locationError]);

  return (
    <GoogleMapsWrapper language={language}>
      <div className="space-y-5">
        {/* Map Control Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.map.title}
              </h1>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {baseLat.toFixed(4)}°N, {baseLng.toFixed(4)}°E
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.map.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={activeCategoryFilter}
              onChange={(e) => setActiveCategoryFilter(e.target.value as 'all' | PlantCategory)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">{t.categories.allCategories}</option>
              {PLANT_CATEGORY_ORDER.map((cat) => (
                <option key={cat} value={cat}>
                  {t.categories[cat].plural}
                </option>
              ))}
            </select>

            <select
              value={activeZoneFilter}
              onChange={(e) => setActiveZoneFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">{t.map.allZones}</option>
              <option value="zone-a">Zone A (ESP32-PREMA-Z1)</option>
              <option value="zone-b">Zone B (ESP32-PREMA-Z2)</option>
              <option value="zone-c">Zone C (ESP32-PREMA-Z3)</option>
            </select>

            <button
              type="button"
              onClick={() => setIsSatellite(!isSatellite)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                isSatellite
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{isSatellite ? t.map.satelliteView : t.map.roadView}</span>
            </button>

            {onOpenAddPlant && (
              <button
                type="button"
                onClick={onOpenAddPlant}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-600 transition-colors whitespace-nowrap"
              >
                <Sprout className="h-3.5 w-3.5" />
                <span>{t.map.registerPlant}</span>
              </button>
            )}
          </div>
        </div>

        {/* Places Search & Map Navigation Bar */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex-1">
              <PlaceSearchBox
                language={language}
                onPlaceSelect={handlePlaceSelect}
                placeholder={t.map.searchPlacePlaceholder}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleLocateMe}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <LocateFixed className="h-3.5 w-3.5 text-emerald-600" />
                <span>{t.map.myLocation}</span>
              </button>
              {positionedPlants.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFitNonce((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>{t.map.fitAllPlants}</span>
                </button>
              )}
            </div>
          </div>

          {geoError && (
            <p className="text-xs text-amber-700 dark:text-amber-400">{geoError}</p>
          )}

          {/* Filter and Legend Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-2.5 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-medium">{t.map.filterPlants}</span>
              <button
                type="button"
                onClick={() => setActiveStatusFilter('all')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  activeStatusFilter === 'all'
                    ? 'bg-slate-900 text-white dark:bg-slate-700'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400'
                }`}
              >
                {t.map.allBtn} ({visiblePlants.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveStatusFilter('healthy')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  activeStatusFilter === 'healthy'
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {t.map.healthyPin}
              </button>
              <button
                type="button"
                onClick={() => setActiveStatusFilter('attention')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  activeStatusFilter === 'attention'
                    ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                    : 'text-amber-700 hover:bg-amber-50 dark:text-amber-400'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                {t.map.attentionPin}
              </button>
              <button
                type="button"
                onClick={() => setActiveStatusFilter('critical')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  activeStatusFilter === 'critical'
                    ? 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-300'
                    : 'text-rose-700 hover:bg-rose-50 dark:text-rose-400'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                {t.map.criticalPin}
              </button>
              <button
                type="button"
                onClick={() => setActiveStatusFilter('newly_planted')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  activeStatusFilter === 'newly_planted'
                    ? 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-300'
                    : 'text-sky-700 hover:bg-sky-50 dark:text-sky-400'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-sky-500" />
                {t.map.newPin}
              </button>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span>{t.map.clickToInspect}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">
                {formatTranslation(t.map.mappedCount, { count: visiblePlants.length })}
              </span>
            </div>
          </div>
        </div>

        {/* Real Google Maps Container (explicit height to avoid 0x0 collapse) */}
        <div className="relative h-[560px] w-full overflow-hidden rounded-2xl border border-slate-300 bg-slate-100 shadow-md dark:border-slate-700 dark:bg-slate-900">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            defaultCenter={{ lat: baseLat, lng: baseLng }}
            defaultZoom={16}
            mapTypeId={isSatellite ? 'hybrid' : 'roadmap'}
            gestureHandling="greedy"
            mapTypeControl={false}
            streetViewControl={true}
            fullscreenControl={true}
            onClick={() => setInspectedMarker(null)}
            style={{ width: '100%', height: '100%' }}
          >
            <MapCameraController
              targetViewport={targetViewport}
              fitNonce={fitNonce}
              plants={positionedPlants}
            />

            {positionedPlants.map((item) => (
              <PlantMarkerItem
                key={item.plant.id}
                item={item}
                isSelected={inspectedMarker?.id === item.plant.id}
                language={language}
                getMarkerColor={getMarkerColor}
                getHealthLabel={getHealthLabel}
                onSelectMarker={setInspectedMarker}
                onOpenDetails={onSelectPlant}
              />
            ))}

            {userLocation && (
              <AdvancedMarker position={userLocation} title={t.map.myLocation}>
                <div className="h-4 w-4 rounded-full border-2 border-white bg-blue-600 shadow-md ring-4 ring-blue-500/30" />
              </AdvancedMarker>
            )}
          </GoogleMap>

          {/* GPS Compass Badge */}
          <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-xl border border-white/20 bg-slate-950/75 px-3 py-2 text-white backdrop-blur-md">
            <div className="flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-xs font-bold font-display">{t.map.badgeTitle}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-300 font-mono">
              <span>{baseLat.toFixed(4)}°N</span>
              <span>{baseLng.toFixed(4)}°E</span>
            </div>
          </div>

          {/* Empty State Overlay */}
          {visiblePlants.length === 0 && (
            <div className="pointer-events-auto absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 rounded-2xl border border-white/20 bg-slate-950/85 p-6 text-center text-white backdrop-blur-md max-w-sm shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 mb-3 shadow-inner">
                <Sprout className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-bold font-display">
                {plants.length === 0 ? t.map.emptyNoneTitle : t.map.emptyFilterTitle}
              </h4>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                {plants.length === 0 ? t.map.emptyNoneDesc : t.map.emptyFilterDesc}
              </p>
              {plants.length === 0 && onOpenAddPlant && (
                <button
                  type="button"
                  onClick={onOpenAddPlant}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-md hover:bg-emerald-500 transition-colors"
                >
                  <Sprout className="h-3.5 w-3.5" />
                  <span>{t.map.registerFirst}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </GoogleMapsWrapper>
  );
};
