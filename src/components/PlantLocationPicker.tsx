import React, { useState, useEffect, useCallback } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  useMap,
  MapMouseEvent
} from '@vis.gl/react-google-maps';
import { LocateFixed, Layers, CheckCircle2 } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../i18n/translations';
import { GoogleMapsWrapper } from './GoogleMapsWrapper';
import { PlaceSearchBox, SelectedPlaceResult } from './PlaceSearchBox';

interface PlantLocationPickerProps {
  language: Language;
  lat: number;
  lng: number;
  onSelectLocation: (lat: number, lng: number, placeLabel?: string) => void;
}

const PickerCameraSync: React.FC<{ lat: number; lng: number }> = ({ lat, lng }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
    map.panTo({ lat, lng });
  }, [map, lat, lng]);

  return null;
};

export const PlantLocationPicker: React.FC<PlantLocationPickerProps> = ({
  language,
  lat,
  lng,
  onSelectLocation
}) => {
  const t = translations[language];
  const [isSatellite, setIsSatellite] = useState(true);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'locating' | 'picked' | 'error'>('idle');

  const safeLat = Number.isFinite(lat) ? lat : 14.1652;
  const safeLng = Number.isFinite(lng) ? lng : 77.8105;

  const handleUseMyLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoStatus('error');
      return;
    }
    setGeoStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onSelectLocation(pos.coords.latitude, pos.coords.longitude);
        setGeoStatus('picked');
      },
      () => {
        setGeoStatus('error');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [onSelectLocation]);

  const handlePlaceSelect = useCallback(
    (place: SelectedPlaceResult) => {
      onSelectLocation(place.lat, place.lng, place.name);
      setGeoStatus('picked');
    },
    [onSelectLocation]
  );

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      const latLng = ev.detail.latLng;
      if (!latLng) return;
      onSelectLocation(latLng.lat, latLng.lng);
      setGeoStatus('picked');
    },
    [onSelectLocation]
  );

  return (
    <GoogleMapsWrapper language={language}>
      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1">
            <PlaceSearchBox
              language={language}
              onPlaceSelect={handlePlaceSelect}
              placeholder={t.map.searchPlacePlaceholder}
              compact
            />
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={geoStatus === 'locating'}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              <span>{t.map.myLocation}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSatellite(!isSatellite)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{isSatellite ? t.map.roadView : t.map.satelliteView}</span>
            </button>
          </div>
        </div>

        <div className="h-52 w-full overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            defaultCenter={{ lat: safeLat, lng: safeLng }}
            defaultZoom={16}
            mapTypeId={isSatellite ? 'hybrid' : 'roadmap'}
            gestureHandling="greedy"
            disableDefaultUI={false}
            streetViewControl={false}
            mapTypeControl={false}
            fullscreenControl={false}
            onClick={handleMapClick}
            style={{ width: '100%', height: '100%' }}
          >
            <PickerCameraSync lat={safeLat} lng={safeLng} />
            <AdvancedMarker
              position={{ lat: safeLat, lng: safeLng }}
              draggable={true}
              onDragEnd={(e) => {
                if (e.latLng) {
                  onSelectLocation(e.latLng.lat(), e.latLng.lng());
                  setGeoStatus('picked');
                }
              }}
            >
              <Pin background="#047857" borderColor="#064e3b" glyphColor="#ffffff" />
            </AdvancedMarker>
          </GoogleMap>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-600 dark:text-slate-300">
            {geoStatus === 'error' ? (
              <span className="text-amber-700 dark:text-amber-400">{t.map.locationError}</span>
            ) : geoStatus === 'picked' ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t.map.gpsUpdated}
              </span>
            ) : (
              t.map.tapMapToSetPin
            )}
          </span>
          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
            {safeLat.toFixed(5)}°N, {safeLng.toFixed(5)}°E
          </span>
        </div>
      </div>
    </GoogleMapsWrapper>
  );
};
