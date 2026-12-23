import React, { useState } from 'react';
import {
  Search,
  Sprout,
  Plus,
  Droplets,
  Thermometer,
  X,
  Trash2,
  Camera,
  Activity,
  Sparkles,
  History,
  ClipboardCheck,
  MapPin,
  Upload
} from 'lucide-react';
import {
  Plant,
  HealthStatus,
  PlantationType,
  PlantCategory,
  PlantationHealthRecord,
  Language
} from '../types';
import { translations, formatTranslation } from '../i18n/translations';
import {
  PLANT_CATEGORIES,
  PLANT_CATEGORY_ORDER,
  CategoryPreset
} from '../data/plantCategories';
import { PlantCategoryIcon } from '../components/PlantCategoryIcon';
import { PlantLocationPicker } from '../components/PlantLocationPicker';

interface PlantMonitoringViewProps {
  plants: Plant[];
  currentUserName?: string;
  language: Language;
  onSavePlant: (plant: Plant) => void;
  onDeletePlant: (id: string) => void;
  onRecordPlantCare?: (
    plantId: string,
    type: 'watering' | 'fertilization',
    details?: string,
    notes?: string,
    photoUrl?: string
  ) => void;
  onRecordHealthAssessment?: (plantId: string, record: PlantationHealthRecord) => void;
  selectedPlantId?: string | null;
  onClearSelectedPlant?: () => void;
  isAddPlantModalOpen?: boolean;
  onCloseAddPlantModal?: () => void;
}

const readImageFilesAsDataUrls = (files: FileList | null, callback: (urls: string[]) => void) => {
  if (!files || files.length === 0) return;
  const readers = Array.from(files).slice(0, 4).map(
    (file) =>
      new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.readAsDataURL(file);
      })
  );
  Promise.all(readers).then((results) => {
    callback(results.filter(Boolean));
  });
};

export const PlantMonitoringView: React.FC<PlantMonitoringViewProps> = ({
  plants,
  currentUserName = 'Field Officer',
  language,
  onSavePlant,
  onDeletePlant,
  onRecordPlantCare,
  onRecordHealthAssessment,
  selectedPlantId,
  onClearSelectedPlant,
  isAddPlantModalOpen = false,
  onCloseAddPlantModal
}) => {
  const t = translations[language];

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PlantCategory>('all');
  const [healthFilter, setHealthFilter] = useState<string>('all');
  const [originFilter, setOriginFilter] = useState<'all' | PlantationType>('all');
  const [speciesFilter, setSpeciesFilter] = useState<string>('all');

  const [inspectingPlant, setInspectingPlant] = useState<Plant | null>(
    selectedPlantId ? plants.find((p) => p.id === selectedPlantId) || null : null
  );
  const [detailTab, setDetailTab] = useState<'inspect' | 'assess' | 'history'>('inspect');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isAddPlantOpen, setIsAddPlantOpen] = useState(isAddPlantModalOpen);

  React.useEffect(() => {
    if (isAddPlantModalOpen) setIsAddPlantOpen(true);
  }, [isAddPlantModalOpen]);

  React.useEffect(() => {
    if (selectedPlantId) {
      const found = plants.find((p) => p.id === selectedPlantId);
      if (found) {
        setInspectingPlant(found);
        setDetailTab('inspect');
        setConfirmDeleteId(null);
        setNewSpecies(found.species);
        setNewCategory(found.plantCategory || 'tree');
        setNewHeight(found.heightCm.toString());
        setNewStatus(found.healthStatus);
        setNewNotes(found.inspectorNotes);
        setNewMoisture(found.soilMoisturePct.toString());
      }
    }
  }, [selectedPlantId]);

  React.useEffect(() => {
    if (inspectingPlant) {
      const fresh = plants.find((p) => p.id === inspectingPlant.id);
      if (fresh) {
        setInspectingPlant(fresh);
      } else {
        setInspectingPlant(null);
        setConfirmDeleteId(null);
      }
    }
  }, [plants]);

  // Quick Inspection Form State
  const [newSpecies, setNewSpecies] = useState('');
  const [newCategory, setNewCategory] = useState<PlantCategory>('tree');
  const [newHeight, setNewHeight] = useState('');
  const [newStatus, setNewStatus] = useState<HealthStatus>('healthy');
  const [newNotes, setNewNotes] = useState('');
  const [newMoisture, setNewMoisture] = useState('');

  // Structured Health Assessment Form State
  const [assmtLeaf, setAssmtLeaf] = useState('');
  const [assmtGrowth, setAssmtGrowth] = useState('');
  const [assmtHeight, setAssmtHeight] = useState('');
  const [assmtMoisture, setAssmtMoisture] = useState('42');
  const [assmtTemp, setAssmtTemp] = useState('28.5');
  const [assmtHumidity, setAssmtHumidity] = useState('60');
  const [assmtPest, setAssmtPest] = useState('');
  const [assmtWaterReq, setAssmtWaterReq] = useState<'low' | 'moderate' | 'high' | 'urgent'>('moderate');
  const [assmtStatus, setAssmtStatus] = useState<'healthy' | 'attention' | 'critical'>('healthy');
  const [assmtNotes, setAssmtNotes] = useState('');
  const [assmtPhotos, setAssmtPhotos] = useState<string[]>([]);

  // Register Plant Form State
  const [addCategory, setAddCategory] = useState<PlantCategory>('flower');
  const [addOrigin, setAddOrigin] = useState<PlantationType>('new');
  const [addId, setAddId] = useState(`PT-FLW-${Math.floor(100 + Math.random() * 900)}`);
  const [addSpecies, setAddSpecies] = useState('');
  const [addBotanical, setAddBotanical] = useState('');
  const [addLocationLabel, setAddLocationLabel] = useState('');
  const [addPlantedDate, setAddPlantedDate] = useState(new Date().toISOString().split('T')[0]);
  const [addAge, setAddAge] = useState('2');
  const [addHeight, setAddHeight] = useState('35');
  const [addGrowthRate, setAddGrowthRate] = useState('3.5');
  const [addMoisture, setAddMoisture] = useState('45');
  const [addStatus, setAddStatus] = useState<HealthStatus>('newly_planted');
  const [addSoilCondition, setAddSoilCondition] = useState('');
  const [addPrevMaint, setAddPrevMaint] = useState('');
  const [addWaterInterval, setAddWaterInterval] = useState('3');
  const [addFertInterval, setAddFertInterval] = useState('30');
  const [addPhoto, setAddPhoto] = useState(PLANT_CATEGORIES.flower.defaultPhoto);
  const [addUploadedPhotos, setAddUploadedPhotos] = useState<string[]>([]);
  const [addZone, setAddZone] = useState('zone-a');
  const [addLat, setAddLat] = useState('14.1652');
  const [addLng, setAddLng] = useState('77.8105');
  const [addNotes, setAddNotes] = useState('');

  const allPresetNames = new Set(
    PLANT_CATEGORY_ORDER.flatMap((c) => PLANT_CATEGORIES[c].presets.map((p) => p.name))
  );

  const handleCategorySwitch = (category: PlantCategory) => {
    setAddCategory(category);
    const meta = PLANT_CATEGORIES[category];
    setAddId(`${meta.tagPrefix}-${Math.floor(100 + Math.random() * 900)}`);
    setAddPhoto(meta.defaultPhoto);
    if (allPresetNames.has(addSpecies)) {
      setAddSpecies('');
      setAddBotanical('');
    }
  };

  const handleSelectPreset = (preset: CategoryPreset) => {
    setAddSpecies(preset.name);
    setAddBotanical(preset.botanical);
    setAddPhoto(preset.photo);
    const tagPrefix = PLANT_CATEGORIES[addCategory].tagPrefix;
    setAddId(`${tagPrefix}-${Math.floor(100 + Math.random() * 900)}`);
  };

  const handleOriginSwitch = (origin: PlantationType) => {
    setAddOrigin(origin);
    if (origin === 'new') {
      setAddStatus('newly_planted');
      setAddAge('2');
      setAddHeight(addCategory === 'tree' ? '45' : '25');
    } else {
      setAddStatus('healthy');
      setAddAge(addCategory === 'tree' ? '24' : '6');
      setAddHeight(addCategory === 'tree' ? '180' : '60');
    }
  };

  const openInspection = (plant: Plant) => {
    setInspectingPlant(plant);
    setDetailTab('inspect');
    setConfirmDeleteId(null);
    setNewSpecies(plant.species);
    setNewCategory(plant.plantCategory || 'tree');
    setNewHeight(plant.heightCm.toString());
    setNewStatus(plant.healthStatus);
    setNewNotes(plant.inspectorNotes);
    setNewMoisture(plant.soilMoisturePct.toString());
    setAssmtLeaf(t.monitoring.defaultLeaf);
    setAssmtGrowth(t.monitoring.defaultGrowth);
    setAssmtPest(t.monitoring.defaultPest);
    setAssmtHeight(plant.heightCm.toString());
    setAssmtMoisture(plant.soilMoisturePct.toString());
    setAssmtTemp((plant.temperatureC || 28.5).toString());
    setAssmtStatus(plant.healthStatus === 'critical' ? 'critical' : plant.healthStatus === 'attention' ? 'attention' : 'healthy');
    setAssmtNotes('');
    setAssmtPhotos([]);
  };

  const closeInspection = () => {
    setInspectingPlant(null);
    setConfirmDeleteId(null);
    if (onClearSelectedPlant) onClearSelectedPlant();
  };

  const handleSaveInspection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectingPlant) return;

    const updatedHeight = parseFloat(newHeight) || inspectingPlant.heightCm;
    const heightDiff = updatedHeight - inspectingPlant.heightCm;
    const newGrowthRate = heightDiff > 0 ? parseFloat(heightDiff.toFixed(1)) : inspectingPlant.growthRateCmMonth;

    const updated: Plant = {
      ...inspectingPlant,
      species: newSpecies.trim() || inspectingPlant.species,
      plantCategory: newCategory,
      heightCm: updatedHeight,
      healthStatus: newStatus,
      inspectorNotes: newNotes,
      soilMoisturePct: parseFloat(newMoisture) || inspectingPlant.soilMoisturePct,
      growthRateCmMonth: newGrowthRate,
      lastInspectionDate: new Date().toISOString().split('T')[0]
    };

    onSavePlant(updated);
    setInspectingPlant(updated);
  };

  const handleSaveHealthAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectingPlant || !onRecordHealthAssessment) return;

    const record: PlantationHealthRecord = {
      id: `hlth-${Date.now()}`,
      date: new Date().toISOString(),
      recordedBy: currentUserName,
      leafCondition: assmtLeaf.trim() || t.monitoring.defaultLeaf,
      treeGrowth: assmtGrowth.trim() || t.monitoring.defaultGrowth,
      averageHeightCm: parseFloat(assmtHeight) || inspectingPlant.heightCm,
      soilMoisturePct: parseFloat(assmtMoisture) || inspectingPlant.soilMoisturePct,
      temperatureC: parseFloat(assmtTemp) || inspectingPlant.temperatureC || 28.5,
      humidityPct: parseFloat(assmtHumidity) || 60,
      pestSymptoms: assmtPest.trim() || t.monitoring.defaultPest,
      waterRequirement: assmtWaterReq,
      healthStatus: assmtStatus,
      notes: assmtNotes.trim() || t.monitoring.saveAssessmentBtn,
      photos: assmtPhotos
    };

    onRecordHealthAssessment(inspectingPlant.id, record);
    setDetailTab('history');
  };

  const handleCreatePlant = (e: React.FormEvent) => {
    e.preventDefault();
    const catMeta = PLANT_CATEGORIES[addCategory];
    const catLoc = t.categories[addCategory];
    const primaryPhoto = addUploadedPhotos[0] || addPhoto || catMeta.defaultPhoto;
    const allPhotos = addUploadedPhotos.length > 0 ? addUploadedPhotos : [primaryPhoto];
    const parsedMoisture = parseFloat(addMoisture);
    const moistureVal = !isNaN(parsedMoisture) ? parsedMoisture : addStatus === 'critical' ? 18.5 : 42.0;

    const newPlant: Plant = {
      id: addId.trim() || `${catMeta.tagPrefix}-${Date.now().toString().slice(-4)}`,
      plantationId: '',
      plantCategory: addCategory,
      plantOrigin: addOrigin,
      locationLabel: addLocationLabel.trim() || t.common.location,
      soilCondition: addSoilCondition.trim(),
      previousMaintenance: addOrigin === 'existing' ? addPrevMaint.trim() : undefined,
      zoneId: addZone,
      species: addSpecies.trim() || catLoc.label,
      botanicalName: addBotanical.trim() || catLoc.label,
      plantedDate: addPlantedDate || new Date().toISOString().split('T')[0],
      ageMonths: parseInt(addAge, 10) || 0,
      heightCm: parseFloat(addHeight) || 0,
      growthRateCmMonth: parseFloat(addGrowthRate) || 0,
      healthStatus: addStatus,
      soilMoisturePct: moistureVal,
      temperatureC: 28.5,
      lastInspectionDate: new Date().toISOString().split('T')[0],
      inspectorNotes: addNotes.trim() || catLoc.subtitle,
      photoUrl: primaryPhoto,
      photos: allPhotos,
      wateringIntervalDays: Math.max(1, parseInt(addWaterInterval, 10) || 3),
      fertilizationIntervalDays: Math.max(1, parseInt(addFertInterval, 10) || 30),
      coordinates: {
        lat: parseFloat(addLat) || 14.1652,
        lng: parseFloat(addLng) || 77.8105,
        xPct: Math.floor(15 + Math.random() * 70),
        yPct: Math.floor(15 + Math.random() * 70)
      }
    };

    onSavePlant(newPlant);
    setIsAddPlantOpen(false);
    setAddSpecies('');
    setAddBotanical('');
    setAddLocationLabel('');
    setAddUploadedPhotos([]);
    setAddNotes('');
    if (onCloseAddPlantModal) onCloseAddPlantModal();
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

  const distinctSpecies = Array.from(new Set(plants.map((p) => p.species)));

  const categoryCounts: Record<'all' | PlantCategory, number> = {
    all: plants.length,
    flower: plants.filter((p) => p.plantCategory === 'flower').length,
    fruit: plants.filter((p) => p.plantCategory === 'fruit').length,
    vegetable: plants.filter((p) => p.plantCategory === 'vegetable').length,
    tree: plants.filter((p) => !p.plantCategory || p.plantCategory === 'tree').length
  };

  const filteredPlants = plants.filter((plant) => {
    const matchesSearch =
      plant.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      plant.species.toLowerCase().includes(searchQuery.toLowerCase()) ||
      plant.botanicalName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (plant.locationLabel || '').toLowerCase().includes(searchQuery.toLowerCase());

    const resolvedCat: PlantCategory = plant.plantCategory || 'tree';
    const matchesCategory = categoryFilter === 'all' || resolvedCat === categoryFilter;
    const matchesHealth = healthFilter === 'all' || plant.healthStatus === healthFilter;
    const matchesOrigin =
      originFilter === 'all' || (plant.plantOrigin || (plant.healthStatus === 'newly_planted' ? 'new' : 'existing')) === originFilter;
    const matchesSpecies = speciesFilter === 'all' || plant.species === speciesFilter;

    return matchesSearch && matchesCategory && matchesHealth && matchesOrigin && matchesSpecies;
  });

  return (
    <div className="space-y-5">
      {/* Title & Action Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
            {t.nav.plantMonitoring}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.monitoring.subtitle}
          </p>
        </div>

        <button
          onClick={() => {
            const prefix = PLANT_CATEGORIES[addCategory].tagPrefix;
            setAddId(`${prefix}-${Math.floor(100 + Math.random() * 900)}`);
            setIsAddPlantOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors shrink-0 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>{t.monitoring.registerPlant}</span>
        </button>
      </div>

      {/* Category Distinction Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all ${
            categoryFilter === 'all'
              ? 'border-emerald-800 bg-emerald-800 text-white shadow-xs'
              : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          <span className="flex items-center gap-2 font-semibold">
            <Sprout className="h-4 w-4 shrink-0" />
            <span>{t.categories.allPlants}</span>
          </span>
          <span className="font-mono-nums font-bold">{categoryCounts.all}</span>
        </button>

        {PLANT_CATEGORY_ORDER.map((cat) => {
          const meta = PLANT_CATEGORIES[cat];
          const catLoc = t.categories[cat];
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all ${
                active
                  ? `${meta.selectedBorderClass} shadow-xs font-bold`
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <span className="flex items-center gap-2 font-semibold">
                <span className={active ? '' : meta.textClass}>
                  <PlantCategoryIcon category={cat} className="h-4 w-4 shrink-0" />
                </span>
                <span>{catLoc.plural}</span>
              </span>
              <span className="font-mono-nums font-bold">{categoryCounts[cat]}</span>
            </button>
          );
        })}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col lg:flex-row gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.monitoring.searchPlaceholder}
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {/* Origin Filter */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg dark:bg-slate-800 shrink-0">
          {[
            { id: 'all', label: t.monitoring.allStages },
            { id: 'new', label: t.monitoring.newlyPlantedStage },
            { id: 'existing', label: t.monitoring.existingStage }
          ].map((org) => (
            <button
              key={org.id}
              onClick={() => setOriginFilter(org.id as any)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                originFilter === org.id
                  ? 'bg-white text-emerald-950 font-bold shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {org.label}
            </button>
          ))}
        </div>

        {/* Health Filter */}
        <select
          value={healthFilter}
          onChange={(e) => setHealthFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 shrink-0"
        >
          <option value="all">{t.monitoring.allHealthStatuses}</option>
          <option value="healthy">{t.health.greenHealthy}</option>
          <option value="attention">{t.health.yellowAttention}</option>
          <option value="critical">{t.health.redCritical}</option>
          <option value="newly_planted">{t.health.blueNew}</option>
        </select>

        {/* Species Select */}
        <select
          value={speciesFilter}
          onChange={(e) => setSpeciesFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 shrink-0"
        >
          <option value="all">{t.monitoring.allPlantNames} ({plants.length})</option>
          {distinctSpecies.map((sp, idx) => (
            <option key={idx} value={sp}>
              {sp}
            </option>
          ))}
        </select>
      </div>

      {/* Grid of Registered Plants */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredPlants.map((plant) => {
          const isHealthy = plant.healthStatus === 'healthy';
          const isAttention = plant.healthStatus === 'attention';
          const isCritical = plant.healthStatus === 'critical';
          const isNew = plant.healthStatus === 'newly_planted';
          const resolvedCat = plant.plantCategory || 'tree';
          const catMeta = PLANT_CATEGORIES[resolvedCat];
          const catLoc = t.categories[resolvedCat];

          return (
            <div
              key={plant.id}
              onClick={() => openInspection(plant)}
              className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs hover:border-emerald-500 transition-all dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between"
            >
              <div>
                <div className="relative h-36 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={plant.photoUrl}
                    alt={plant.species}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-2.5 left-2.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold shadow-xs bg-white/95 dark:bg-slate-900/95 ${catMeta.textClass} border-slate-200/80 dark:border-slate-700`}
                    >
                      <PlantCategoryIcon category={plant.plantCategory} className="h-3 w-3" />
                      <span>{catLoc.label}</span>
                    </span>
                  </div>
                  <div className="absolute top-2.5 right-2.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold shadow-xs ${
                        isHealthy
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : isAttention
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : isCritical
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          : 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                      }`}
                    >
                      {isHealthy && `● ${t.health.healthy}`}
                      {isAttention && `▲ ${t.health.attention}`}
                      {isCritical && `✖ ${t.health.critical}`}
                      {isNew && `✦ ${t.health.newlyPlanted}`}
                    </span>
                  </div>

                  <div className="absolute bottom-2 left-2 rounded-md bg-slate-950/75 px-2 py-0.5 font-mono text-[11px] font-bold text-white backdrop-blur-xs">
                    {plant.id}
                  </div>
                </div>

                <div className="p-3.5 space-y-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {plant.species}
                      </h3>
                      <span className="text-[10px] font-medium text-slate-400 shrink-0">
                        {plant.plantOrigin === 'existing' ? t.common.existingLabel : t.common.newLabel}
                      </span>
                    </div>
                    <p className="text-[11px] italic text-slate-500 dark:text-slate-400 truncate">
                      {plant.botanicalName && plant.botanicalName !== catMeta.label && plant.botanicalName !== catLoc.label
                        ? `${catLoc.label} · ${plant.botanicalName}`
                        : catLoc.label}
                    </p>
                    {plant.locationLabel && (
                      <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        <MapPin className="h-3 w-3 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        <span>{plant.locationLabel}</span>
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 py-2 border-y border-slate-100 dark:border-slate-800 text-center">
                    <div>
                      <span className="block text-[10px] text-slate-400">{t.monitoring.height}</span>
                      <span className="text-xs font-bold font-mono-nums text-slate-800 dark:text-slate-200">
                        {plant.heightCm} cm
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400">{t.monitoring.growthRate}</span>
                      <span className="text-xs font-bold font-mono-nums text-emerald-700 dark:text-emerald-400">
                        +{plant.growthRateCmMonth} cm/mo
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1 font-mono-nums">
                      <Droplets className="h-3 w-3 text-emerald-600" />
                      {t.monitoring.moisture}: {plant.soilMoisturePct}%
                    </span>
                    <span className="flex items-center gap-1 font-mono-nums">
                      <Thermometer className="h-3 w-3 text-amber-600" />
                      {plant.temperatureC}°C
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 bg-slate-50/50 px-3.5 py-2 text-[10px] text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 flex items-center justify-between gap-2">
                {confirmDeleteId === plant.id ? (
                  <div
                    className="flex items-center justify-between w-full gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="font-semibold text-rose-600">{t.monitoring.deleteQuestion}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeletePlant(plant.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-sm bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-700"
                      >
                        {t.common.yesDelete}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-sm border border-slate-300 px-1.5 py-0.5 text-[10px] text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      >
                        {t.common.cancel}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <span className="truncate">{t.monitoring.waterNext}: {plant.nextWateringDate || t.monitoring.scheduled}</span>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteId(plant.id);
                        }}
                        className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 font-semibold"
                        title={t.common.delete}
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>{t.common.delete}</span>
                      </button>
                      <span className="text-emerald-700 font-semibold group-hover:underline dark:text-emerald-400">
                        {t.monitoring.inspectArrow}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {plants.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-12 text-center dark:border-emerald-800 dark:bg-emerald-950/20">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 shadow-xs">
            <Sprout className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-slate-100 font-display">
            {t.monitoring.noPlantsTitle}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.monitoring.noPlantsDesc}
          </p>
          <button
            onClick={() => {
              const prefix = PLANT_CATEGORIES[addCategory].tagPrefix;
              setAddId(`${prefix}-${Math.floor(100 + Math.random() * 900)}`);
              setIsAddPlantOpen(true);
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-emerald-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>{t.monitoring.registerFirstPlant}</span>
          </button>
        </div>
      ) : filteredPlants.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <Sprout className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
          <h3 className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-200">{t.monitoring.noMatchTitle}</h3>
          <p className="mt-1 text-xs text-slate-500">{t.monitoring.noMatchDesc}</p>
        </div>
      ) : null}

      {/* Individual Plant Inspection, Health Assessment & History Modal */}
      {inspectingPlant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <button
              onClick={closeInspection}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              aria-label={t.common.close}
            >
              <X className="h-5 w-5" />
            </button>

            <div className="space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between gap-4 pr-8">
                <div className="flex items-start gap-4 min-w-0">
                  <img
                    src={inspectingPlant.photoUrl}
                    alt={inspectingPlant.species}
                    className="h-20 w-20 rounded-xl object-cover border border-slate-200 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300">
                        {inspectingPlant.id}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          PLANT_CATEGORIES[inspectingPlant.plantCategory || 'tree'].textClass
                        }`}
                      >
                        <PlantCategoryIcon category={inspectingPlant.plantCategory} className="h-3.5 w-3.5" />
                        <span>{t.categories[inspectingPlant.plantCategory || 'tree'].label}</span>
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span
                        className={`font-bold ${
                          inspectingPlant.healthStatus === 'healthy'
                            ? 'text-emerald-700'
                            : inspectingPlant.healthStatus === 'attention'
                            ? 'text-amber-700'
                            : inspectingPlant.healthStatus === 'critical'
                            ? 'text-rose-700'
                            : 'text-sky-700'
                        }`}
                      >
                        {getHealthLabel(inspectingPlant.healthStatus)}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500">
                        {inspectingPlant.plantOrigin === 'existing' ? t.monitoring.existingStage : t.monitoring.newlyPlantedStage}
                      </span>
                    </div>
                    <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100 font-display">
                      {inspectingPlant.species}
                    </h2>
                    <p className="text-xs italic text-slate-500">
                      {inspectingPlant.botanicalName} · {inspectingPlant.locationLabel || inspectingPlant.zoneId.toUpperCase()} · {formatTranslation(t.common.monthsOld, { months: inspectingPlant.ageMonths })}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(inspectingPlant.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400 shrink-0 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.common.delete}</span>
                </button>
              </div>

              {confirmDeleteId === inspectingPlant.id && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-xs dark:border-rose-900/50 dark:bg-rose-950/30">
                  <span className="font-semibold text-rose-800 dark:text-rose-300">
                    {formatTranslation(t.monitoring.confirmDeleteMsg, {
                      name: inspectingPlant.species,
                      id: inspectingPlant.id
                    })}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = inspectingPlant.id;
                        closeInspection();
                        onDeletePlant(targetId);
                      }}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      {t.common.confirmDelete}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {t.common.cancel}
                    </button>
                  </div>
                </div>
              )}

              {/* Watering & Fertilization Quick Care Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="flex items-center gap-1 font-semibold text-blue-800 dark:text-blue-400">
                      <Droplets className="h-3.5 w-3.5" />
                      {t.monitoring.nextWatering} ({inspectingPlant.wateringIntervalDays || 3}d)
                    </span>
                    <span className="font-mono-nums text-[11px] text-slate-600 dark:text-slate-400">
                      {inspectingPlant.nextWateringDate || t.monitoring.scheduled}
                    </span>
                  </div>
                  {onRecordPlantCare && (
                    <button
                      type="button"
                      onClick={() => onRecordPlantCare(inspectingPlant.id, 'watering')}
                      className="rounded-lg bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-600 whitespace-nowrap"
                    >
                      {t.monitoring.wateredNow}
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="flex items-center gap-1 font-semibold text-amber-800 dark:text-amber-400">
                      <Sparkles className="h-3.5 w-3.5" />
                      {t.monitoring.nextFertilization} ({inspectingPlant.fertilizationIntervalDays || 30}d)
                    </span>
                    <span className="font-mono-nums text-[11px] text-slate-600 dark:text-slate-400">
                      {inspectingPlant.nextFertilizationDate || t.monitoring.scheduled}
                    </span>
                  </div>
                  {onRecordPlantCare && (
                    <button
                      type="button"
                      onClick={() => onRecordPlantCare(inspectingPlant.id, 'fertilization')}
                      className="rounded-lg bg-amber-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-600 whitespace-nowrap"
                    >
                      {t.monitoring.fertilizedNow}
                    </button>
                  )}
                </div>
              </div>

              {/* Detail Tabs */}
              <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2">
                <button
                  type="button"
                  onClick={() => setDetailTab('inspect')}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    detailTab === 'inspect'
                      ? 'bg-emerald-800 text-white'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <Activity className="h-3.5 w-3.5" />
                  <span>{t.monitoring.tabQuickInspect}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab('assess')}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    detailTab === 'assess'
                      ? 'bg-emerald-800 text-white'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  <span>{t.monitoring.tabHealthAssess}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab('history')}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    detailTab === 'history'
                      ? 'bg-emerald-800 text-white'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  <span>
                    {formatTranslation(t.monitoring.tabHistory, {
                      count: (inspectingPlant.photos || [inspectingPlant.photoUrl]).length
                    })}
                  </span>
                </button>
              </div>

              {/* TAB 1: Quick Inspection */}
              {detailTab === 'inspect' && (
                <form onSubmit={handleSaveInspection} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t.monitoring.plantNameLabel}
                      </label>
                      <input
                        type="text"
                        required
                        value={newSpecies}
                        onChange={(e) => setNewSpecies(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t.monitoring.plantCategoryLabel}
                      </label>
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as PlantCategory)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        {PLANT_CATEGORY_ORDER.map((cat) => (
                          <option key={cat} value={cat}>
                            {t.categories[cat].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t.monitoring.currentHeightCm}
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={newHeight}
                        onChange={(e) => setNewHeight(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t.monitoring.soilMoisturePct}
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={newMoisture}
                        onChange={(e) => setNewMoisture(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {t.monitoring.healthClassification} *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewStatus('healthy')}
                        className={`p-2 rounded-lg border text-xs font-semibold text-center transition-colors ${
                          newStatus === 'healthy'
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {t.health.greenHealthy}
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewStatus('attention')}
                        className={`p-2 rounded-lg border text-xs font-semibold text-center transition-colors ${
                          newStatus === 'attention'
                            ? 'border-amber-600 bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {t.health.yellowAttention}
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewStatus('critical')}
                        className={`p-2 rounded-lg border text-xs font-semibold text-center transition-colors ${
                          newStatus === 'critical'
                            ? 'border-rose-600 bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {t.health.redCritical}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {t.monitoring.fieldNotes}
                    </label>
                    <textarea
                      rows={3}
                      value={newNotes}
                      onChange={(e) => setNewNotes(e.target.value)}
                      placeholder={t.monitoring.fieldNotesPlaceholder}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={closeInspection}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      {t.common.close}
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 shadow-xs"
                    >
                      {t.monitoring.saveInspection}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: Full Health Assessment */}
              {detailTab === 'assess' && (
                <form onSubmit={handleSaveHealthAssessment} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t.monitoring.leafCondition}
                      </label>
                      <input
                        type="text"
                        required
                        value={assmtLeaf}
                        onChange={(e) => setAssmtLeaf(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t.monitoring.growthObs}
                      </label>
                      <input
                        type="text"
                        required
                        value={assmtGrowth}
                        onChange={(e) => setAssmtGrowth(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t.monitoring.heightCm}
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={assmtHeight}
                        onChange={(e) => setAssmtHeight(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t.monitoring.soilMoisturePct}
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={assmtMoisture}
                        onChange={(e) => setAssmtMoisture(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t.monitoring.tempC}
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={assmtTemp}
                        onChange={(e) => setAssmtTemp(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t.monitoring.humidityPct}
                      </label>
                      <input
                        type="number"
                        step="1"
                        value={assmtHumidity}
                        onChange={(e) => setAssmtHumidity(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t.monitoring.pestSymptoms}
                      </label>
                      <input
                        type="text"
                        value={assmtPest}
                        onChange={(e) => setAssmtPest(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t.monitoring.waterRequirement}
                      </label>
                      <select
                        value={assmtWaterReq}
                        onChange={(e) => setAssmtWaterReq(e.target.value as any)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="low">{t.monitoring.waterLow}</option>
                        <option value="moderate">{t.monitoring.waterModerate}</option>
                        <option value="high">{t.monitoring.waterHigh}</option>
                        <option value="urgent">{t.monitoring.waterUrgent}</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {t.monitoring.overallHealth}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['healthy', 'attention', 'critical'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setAssmtStatus(st)}
                          className={`p-2 rounded-lg border text-xs font-semibold ${
                            assmtStatus === st
                              ? st === 'healthy'
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : st === 'attention'
                                ? 'border-amber-600 bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                : 'border-rose-600 bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                              : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                          }`}
                        >
                          {st === 'healthy'
                            ? t.health.greenHealthy
                            : st === 'attention'
                            ? t.health.yellowAttention
                            : t.health.redCritical}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {t.monitoring.uploadRecentPhoto} ({t.common.optional})
                    </label>
                    <label className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-600 cursor-pointer hover:border-emerald-600 dark:border-slate-700 dark:text-slate-300">
                      <Upload className="h-3.5 w-3.5 text-emerald-700" />
                      <span>
                        {assmtPhotos.length > 0
                          ? formatTranslation(t.monitoring.photosAttached, { count: assmtPhotos.length })
                          : t.monitoring.choosePhoto}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => readImageFilesAsDataUrls(e.target.files, setAssmtPhotos)}
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {t.monitoring.assessmentNotes}
                    </label>
                    <textarea
                      rows={2}
                      value={assmtNotes}
                      onChange={(e) => setAssmtNotes(e.target.value)}
                      placeholder={t.monitoring.assessmentPlaceholder}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      {t.monitoring.saveAssessmentBtn}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: Care, Assessment & Photo History */}
              {detailTab === 'history' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                      <Camera className="h-3.5 w-3.5 text-emerald-700" />
                      <span>
                        {formatTranslation(t.monitoring.plantPhotosTitle, {
                          count: (inspectingPlant.photos || [inspectingPlant.photoUrl]).length
                        })}
                      </span>
                    </h4>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {(inspectingPlant.photos && inspectingPlant.photos.length > 0
                        ? inspectingPlant.photos
                        : [inspectingPlant.photoUrl]
                      ).map((src, idx) => (
                        <img
                          key={idx}
                          src={src}
                          alt={`${inspectingPlant.species} ${idx + 1}`}
                          className="h-20 w-full rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                          referrerPolicy="no-referrer"
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                      {t.monitoring.careHistoryTitle} ({(inspectingPlant.careHistory || []).length})
                    </h4>
                    {(inspectingPlant.careHistory || []).length === 0 ? (
                      <p className="text-xs text-slate-500">{t.monitoring.noCareEvents}</p>
                    ) : (
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {(inspectingPlant.careHistory || []).map((log) => (
                          <div
                            key={log.id}
                            className="rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-800"
                          >
                            <div className="flex items-center justify-between font-semibold">
                              <span className="capitalize text-slate-800 dark:text-slate-200">
                                {log.type === 'watering'
                                  ? t.activities.watering
                                  : log.type === 'fertilization'
                                  ? t.activities.fertilization
                                  : log.type}
                              </span>
                              <span className="font-mono-nums text-[11px] text-slate-500">
                                {new Date(log.date).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">{log.details}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                      {t.monitoring.healthHistoryTitle} ({(inspectingPlant.healthHistory || []).length})
                    </h4>
                    {(inspectingPlant.healthHistory || []).length === 0 ? (
                      <p className="text-xs text-slate-500">{t.monitoring.noHealthAssessments}</p>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {(inspectingPlant.healthHistory || []).map((rec) => (
                          <div
                            key={rec.id}
                            className="rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-800"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                {getHealthLabel(rec.healthStatus)} · {t.dashboard.waterLabel}: {rec.waterRequirement}
                              </span>
                              <span className="font-mono-nums text-[11px] text-slate-500">
                                {new Date(rec.date).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                              {rec.leafCondition} · {t.monitoring.moisture} {rec.soilMoisturePct}% · {rec.pestSymptoms}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Register Plant Modal */}
      {isAddPlantOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <button
              onClick={() => {
                setIsAddPlantOpen(false);
                if (onCloseAddPlantModal) onCloseAddPlantModal();
              }}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              aria-label={t.common.close}
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.monitoring.modalTitle}
              </h2>
              <p className="text-xs text-slate-500">
                {t.monitoring.modalSubtitle}
              </p>
            </div>

            <form onSubmit={handleCreatePlant} className="space-y-4">
              {/* Category Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.monitoring.stepCategory} *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PLANT_CATEGORY_ORDER.map((cat) => {
                    const meta = PLANT_CATEGORIES[cat];
                    const catLoc = t.categories[cat];
                    const selected = addCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleCategorySwitch(cat)}
                        className={`rounded-xl border p-2.5 text-left transition-all ${
                          selected
                            ? meta.selectedBorderClass
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className={`flex items-center gap-1.5 text-xs font-bold ${selected ? '' : meta.textClass}`}>
                          <PlantCategoryIcon category={cat} className="h-4 w-4 shrink-0" />
                          <span>{catLoc.label}</span>
                        </div>
                        <span className="block text-[10px] opacity-75 mt-1 leading-tight">
                          {catLoc.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stage Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.monitoring.stepStage} *
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleOriginSwitch('new')}
                    className={`rounded-xl border p-2.5 text-left transition-all ${
                      addOrigin === 'new'
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-100'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="block text-xs font-bold">{t.monitoring.stageNewTitle}</span>
                    <span className="block text-[10px] opacity-75 mt-0.5">{t.monitoring.stageNewDesc}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOriginSwitch('existing')}
                    className={`rounded-xl border p-2.5 text-left transition-all ${
                      addOrigin === 'existing'
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-100'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="block text-xs font-bold">{t.monitoring.stageExistingTitle}</span>
                    <span className="block text-[10px] opacity-75 mt-0.5">{t.monitoring.stageExistingDesc}</span>
                  </button>
                </div>
              </div>

              {/* Custom Plant Name & Optional Botanical / Variety */}
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                      {t.monitoring.customNameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={addSpecies}
                      onChange={(e) => setAddSpecies(e.target.value)}
                      placeholder={t.monitoring.customNamePlaceholder[addCategory]}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t.monitoring.varietyLabel} ({t.common.optional})
                    </label>
                    <input
                      type="text"
                      value={addBotanical}
                      onChange={(e) => setAddBotanical(e.target.value)}
                      placeholder={t.monitoring.varietyPlaceholder}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    {t.categories[addCategory].label} · {t.monitoring.quickSuggestionsLabel}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PLANT_CATEGORIES[addCategory].presets.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => handleSelectPreset(p)}
                        className={`text-[11px] px-2.5 py-1 rounded-md border font-medium transition-colors ${
                          addSpecies === p.name
                            ? 'bg-emerald-800 text-white border-emerald-900 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Location Label & ESP32 Sensor Zone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.monitoring.locationSpotLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={addLocationLabel}
                    onChange={(e) => setAddLocationLabel(e.target.value)}
                    placeholder={t.monitoring.locationSpotPlaceholder}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.monitoring.sensorZoneLabel}
                  </label>
                  <select
                    value={addZone}
                    onChange={(e) => setAddZone(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="zone-a">Zone A (ESP32-PREMA-Z1)</option>
                    <option value="zone-b">Zone B (ESP32-PREMA-Z2)</option>
                    <option value="zone-c">Zone C (ESP32-PREMA-Z3)</option>
                  </select>
                </div>
              </div>

              {/* Tag ID & Health Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t.monitoring.tagIdLabel} *
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setAddId(`${PLANT_CATEGORIES[addCategory].tagPrefix}-${Math.floor(100 + Math.random() * 900)}`)
                      }
                      className="text-[10px] text-emerald-700 hover:underline dark:text-emerald-400 font-semibold"
                    >
                      {t.monitoring.regenerateTag}
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={addId}
                    onChange={(e) => setAddId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.monitoring.currentHealthLabel} *
                  </label>
                  <select
                    value={addStatus}
                    onChange={(e) => setAddStatus(e.target.value as HealthStatus)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="healthy">{t.health.greenHealthy}</option>
                    <option value="attention">{t.health.yellowAttention}</option>
                    <option value="critical">{t.health.redCritical}</option>
                    <option value="newly_planted">{t.health.blueNew}</option>
                  </select>
                </div>
              </div>

              {/* Measurements & Dates */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {addOrigin === 'existing' ? t.monitoring.plantingDateOpt : t.monitoring.plantingDate}
                  </label>
                  <input
                    type="date"
                    value={addPlantedDate}
                    onChange={(e) => setAddPlantedDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.monitoring.ageMonths}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={addAge}
                    onChange={(e) => setAddAge(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.monitoring.heightCm}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={addHeight}
                    onChange={(e) => setAddHeight(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.monitoring.soilMoisturePct}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={addMoisture}
                    onChange={(e) => setAddMoisture(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Watering & Fertilization Intervals */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <div>
                  <label className="block text-xs font-semibold text-blue-900 dark:text-blue-300 mb-1">
                    {t.monitoring.waterIntervalLabel}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={addWaterInterval}
                    onChange={(e) => setAddWaterInterval(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-amber-900 dark:text-amber-300 mb-1">
                    {t.monitoring.fertIntervalLabel}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={addFertInterval}
                    onChange={(e) => setAddFertInterval(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Existing Plant Details */}
              {addOrigin === 'existing' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {t.monitoring.soilConditionLabel}
                    </label>
                    <input
                      type="text"
                      value={addSoilCondition}
                      onChange={(e) => setAddSoilCondition(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {t.monitoring.prevMaintLabel} ({t.common.optional})
                    </label>
                    <input
                      type="text"
                      value={addPrevMaint}
                      onChange={(e) => setAddPrevMaint(e.target.value)}
                      placeholder={t.monitoring.prevMaintPlaceholder}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}

              {/* Photo Upload */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.monitoring.uploadPhotosOpt} ({t.common.optional})
                </label>
                <label className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-600 cursor-pointer hover:border-emerald-600 dark:border-slate-700 dark:text-slate-300">
                  <Upload className="h-3.5 w-3.5 text-emerald-700" />
                  <span>
                    {addUploadedPhotos.length > 0
                      ? formatTranslation(t.monitoring.photosSelected, { count: addUploadedPhotos.length })
                      : t.monitoring.uploadHint}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => readImageFilesAsDataUrls(e.target.files, setAddUploadedPhotos)}
                  />
                </label>
              </div>

              {/* Interactive Google Maps Location Picker & GPS Coordinates */}
              <div className="space-y-3">
                <PlantLocationPicker
                  language={language}
                  lat={parseFloat(addLat) || 14.1652}
                  lng={parseFloat(addLng) || 77.8105}
                  onSelectLocation={(pickedLat, pickedLng, placeLabel) => {
                    setAddLat(pickedLat.toFixed(6));
                    setAddLng(pickedLng.toFixed(6));
                    if (placeLabel && !addLocationLabel.trim()) {
                      setAddLocationLabel(placeLabel);
                    }
                  }}
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {t.monitoring.gpsLat}
                    </label>
                    <input
                      type="text"
                      value={addLat}
                      onChange={(e) => setAddLat(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {t.monitoring.gpsLng}
                    </label>
                    <input
                      type="text"
                      value={addLng}
                      onChange={(e) => setAddLng(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.monitoring.inspectionNotesLabel}
                </label>
                <textarea
                  rows={2}
                  value={addNotes}
                  onChange={(e) => setAddNotes(e.target.value)}
                  placeholder={t.monitoring.inspectionNotesPlaceholder}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddPlantOpen(false);
                    if (onCloseAddPlantModal) onCloseAddPlantModal();
                  }}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-800 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                >
                  {t.monitoring.submitPlantBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
