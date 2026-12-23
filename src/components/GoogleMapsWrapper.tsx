import React, { useEffect } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  useApiLoadingStatus
} from '@vis.gl/react-google-maps';
import { AlertTriangle, MapPin } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../i18n/translations';

interface GoogleMapsWrapperProps {
  language: Language;
  children: React.ReactNode;
}

const MapsStatusMonitor: React.FC<{ language: Language; children: React.ReactNode }> = ({
  language,
  children
}) => {
  const status = useApiLoadingStatus();
  const t = translations[language];

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [status]);

  if (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center dark:border-amber-900/50 dark:bg-amber-950/20">
        <AlertTriangle className="h-8 w-8 text-amber-600 mb-2" />
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t.map.mapKeyMissing}
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          {t.map.placesSearchError}
        </p>
      </div>
    );
  }

  return <>{children}</>;
};

export const GoogleMapsWrapper: React.FC<GoogleMapsWrapperProps> = ({ language, children }) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const t = translations[language];

  if (!apiKey) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <MapPin className="h-8 w-8 text-emerald-700 mb-2" />
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t.map.mapKeyMissing}
        </p>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={['marker', 'places']}
      language={language}
      region="IN"
    >
      <MapsStatusMonitor language={language}>{children}</MapsStatusMonitor>
    </APIProvider>
  );
};
