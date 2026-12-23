import React, { useState } from 'react';
import { 
  Building2, 
  Users, 
  Cpu, 
  Bell, 
  Globe, 
  Lock, 
  Save, 
  CheckCircle2, 
  Plus, 
  Trash2, 
  ShieldCheck, 
  RotateCcw, 
  Download,
  AlertTriangle
} from 'lucide-react';
import { OrganizationSettings, TeamMember, ESP32Device, Language, Role } from '../types';
import { translations } from '../i18n/translations';

interface SettingsViewProps {
  settings: OrganizationSettings;
  teamMembers: TeamMember[];
  devices: ESP32Device[];
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onSaveSettings: (settings: OrganizationSettings) => void;
  onSaveTeamMember: (member: TeamMember) => void;
  onSaveDevice: (device: ESP32Device) => void;
  onResetData: () => void;
  onExportData: () => void;
}

type SettingsSection = 
  | 'organization'
  | 'team'
  | 'devices'
  | 'notifications'
  | 'language'
  | 'security';

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  teamMembers,
  devices,
  language,
  onLanguageChange,
  onSaveSettings,
  onSaveTeamMember,
  onSaveDevice,
  onResetData,
  onExportData
}) => {
  const t = translations[language];

  const [activeSection, setActiveSection] = useState<SettingsSection>('organization');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Org Settings State
  const [trustName, setTrustName] = useState(settings.trustName);
  const [regNum, setRegNum] = useState(settings.registrationNumber);
  const [hq, setHq] = useState(settings.headquarters);
  const [contactEmail, setContactEmail] = useState(settings.contactEmail);
  const [contactPhone, setContactPhone] = useState(settings.contactPhone);
  const [telemetryInterval, setTelemetryInterval] = useState(settings.telemetryIntervalSec.toString());
  const [moistureThreshold, setMoistureThreshold] = useState(settings.soilMoistureLowThreshold.toString());
  const [tempThreshold, setTempThreshold] = useState(settings.temperatureHighThreshold.toString());
  const [waterDays, setWaterDays] = useState((settings.defaultWateringIntervalDays ?? 3).toString());
  const [fertDays, setFertDays] = useState((settings.defaultFertilizationIntervalDays ?? 30).toString());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Password State
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  // Add Member Modal State
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [memName, setMemName] = useState('');
  const [memEmail, setMemEmail] = useState('');
  const [memRole, setMemRole] = useState<Role>('user');
  const [memDesignation, setMemDesignation] = useState('Horticultural Field Officer');
  const [memPhone, setMemPhone] = useState('+91 ');

  const showSuccess = (msg: string) => {
    setErrorMessage(null);
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleSaveOrg = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      trustName,
      registrationNumber: regNum,
      headquarters: hq,
      contactEmail,
      contactPhone,
      telemetryIntervalSec: parseInt(telemetryInterval, 10) || 30,
      soilMoistureLowThreshold: parseFloat(moistureThreshold) || 25,
      temperatureHighThreshold: parseFloat(tempThreshold) || 35,
      defaultWateringIntervalDays: Math.max(1, parseInt(waterDays, 10) || 3),
      defaultFertilizationIntervalDays: Math.max(1, parseInt(fertDays, 10) || 30)
    });
      showSuccess(t.settingsView.msgOrgSaved);
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw !== confirmPw) {
      setErrorMessage(t.settingsView.msgPassMismatch);
      return;
    }
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    showSuccess(t.settingsView.msgPassUpdated);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const newMember: TeamMember = {
      id: `tm-${Date.now()}`,
      name: memName,
      email: memEmail,
      role: memRole,
      designation: memDesignation,
      phone: memPhone,
      status: 'active'
    };
    onSaveTeamMember(newMember);
    setIsAddMemberOpen(false);
    setMemName('');
    setMemEmail('');
    showSuccess(`${t.settingsView.msgMemberAdded} (${memName})`);
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
          {t.nav.settings}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t.settingsView.subtitle}
        </p>
      </div>

      {successMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Settings Navigation Tabs */}
      <div className="flex flex-col md:flex-row gap-6">
        {/* Navigation Sidebar */}
        <div className="w-full md:w-64 space-y-1 shrink-0">
          {[
            { id: 'organization', label: t.settingsView.secOrg, icon: <Building2 className="h-4 w-4" /> },
            { id: 'team', label: `${t.settingsView.secTeam} (${teamMembers.length})`, icon: <Users className="h-4 w-4" /> },
            { id: 'devices', label: `${t.settingsView.secDevices} (${devices.length})`, icon: <Cpu className="h-4 w-4" /> },
            { id: 'notifications', label: t.settingsView.secNotifications, icon: <Bell className="h-4 w-4" /> },
            { id: 'language', label: t.settingsView.secLanguage, icon: <Globe className="h-4 w-4" /> },
            { id: 'security', label: t.settingsView.secSecurity, icon: <Lock className="h-4 w-4" /> }
          ].map((sec) => (
            <button
              key={sec.id}
              onClick={() => setActiveSection(sec.id as SettingsSection)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-xs font-semibold text-left transition-colors ${
                activeSection === sec.id
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {sec.icon}
              <span>{sec.label}</span>
            </button>
          ))}

          <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <button
              onClick={onExportData}
              className="flex w-full items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.settingsView.exportBackup}</span>
            </button>

            {!confirmResetOpen ? (
              <button
                onClick={() => setConfirmResetOpen(true)}
                className="flex w-full items-center gap-2 rounded-lg border border-rose-200 bg-rose-50/50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.settingsView.resetBaseline}</span>
              </button>
            ) : (
              <div className="rounded-lg border border-rose-300 bg-rose-50 p-2.5 space-y-2 dark:border-rose-800 dark:bg-rose-950/60">
                <p className="text-[11px] font-semibold text-rose-900 dark:text-rose-200">
                  {t.settingsView.confirmResetMsg}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetData();
                      setConfirmResetOpen(false);
                      showSuccess(t.settingsView.msgResetDone);
                    }}
                    className="rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                  >
                    {t.common.confirm}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetOpen(false)}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300"
                  >
                    {t.common.cancel}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          {/* SECTION 1: ORGANIZATION */}
          {activeSection === 'organization' && (
            <form onSubmit={handleSaveOrg} className="space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.settingsView.orgTitle}
              </h2>
              <p className="text-xs text-slate-500">
                {t.settingsView.orgSub}
              </p>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.settingsView.trustName}
                </label>
                <input
                  type="text"
                  value={trustName}
                  onChange={(e) => setTrustName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.settingsView.regNum}
                  </label>
                  <input
                    type="text"
                    value={regNum}
                    onChange={(e) => setRegNum(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.settingsView.hq}
                  </label>
                  <input
                    type="text"
                    value={hq}
                    onChange={(e) => setHq(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.settingsView.contactEmail}
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.settingsView.emergencyPhone}
                  </label>
                  <input
                    type="text"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{t.settingsView.saveOrgBtn}</span>
                </button>
              </div>
            </form>
          )}

          {/* SECTION 2: TEAM MEMBERS */}
          {activeSection === 'team' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">
                    {t.settingsView.teamTitle}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {t.settingsView.teamSub}
                  </p>
                </div>

                <button
                  onClick={() => setIsAddMemberOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t.settingsView.addMemberBtn}</span>
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {teamMembers.map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{m.name}</span>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                          m.role === 'admin' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {m.role === 'admin' ? t.common.roleAdmin : m.role === 'manager' ? t.common.roleManager : t.common.roleWorker}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">{m.designation} · {m.email} · {m.phone}</p>
                    </div>

                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 capitalize">
                      ● {m.status}
                    </span>
                  </div>
                ))}
              </div>

              {/* Add Member Dialog */}
              {isAddMemberOpen && (
                <div className="p-4 rounded-xl border border-emerald-300 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/20 space-y-3">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">{t.settingsView.addMemberModalTitle}</h3>
                  <form onSubmit={handleAddMember} className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder={t.profile.fullName}
                      value={memName}
                      onChange={(e) => setMemName(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white p-2 text-xs dark:bg-slate-800 dark:border-slate-700"
                    />
                    <input
                      type="email"
                      required
                      placeholder={t.profile.email}
                      value={memEmail}
                      onChange={(e) => setMemEmail(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white p-2 text-xs dark:bg-slate-800 dark:border-slate-700"
                    />
                    <input
                      type="text"
                      placeholder={t.settingsView.designation}
                      value={memDesignation}
                      onChange={(e) => setMemDesignation(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white p-2 text-xs dark:bg-slate-800 dark:border-slate-700"
                    />
                    <select
                      value={memRole}
                      onChange={(e) => setMemRole(e.target.value as Role)}
                      className="rounded-lg border border-slate-300 bg-white p-2 text-xs dark:bg-slate-800 dark:border-slate-700"
                    >
                      <option value="user">{t.common.roleUser}</option>
                      <option value="admin">{t.common.roleAdmin}</option>
                    </select>

                    <div className="col-span-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddMemberOpen(false)}
                        className="px-3 py-1.5 rounded-lg border text-xs"
                      >
                        {t.common.cancel}
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-emerald-800 text-white font-semibold text-xs"
                      >
                        {t.settingsView.saveMemberBtn}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* SECTION 3: DEVICES */}
          {activeSection === 'devices' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">
                  {t.settingsView.devicesTitle}
                </h2>
                <p className="text-xs text-slate-500">
                  {t.settingsView.devicesSub}
                </p>
              </div>

              <div className="space-y-3">
                {devices.map((d) => (
                  <div key={d.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">{d.deviceId}</span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">({d.name})</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500">
                          {d.firmwareVersion}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                        <span>{t.settingsView.macPrefix} {d.macAddress}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t.settingsView.ipPrefix} {d.ipAddress}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t.settingsView.batteryPrefix} {d.batteryPct}%</span>
                      </div>
                    </div>

                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 capitalize">
                      ● {d.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 4: NOTIFICATIONS & THRESHOLDS */}
          {activeSection === 'notifications' && (
            <form onSubmit={handleSaveOrg} className="space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.settingsView.thresholdsTitle}
              </h2>
              <p className="text-xs text-slate-500">
                {t.settingsView.thresholdsSub}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.settingsView.moistureTrigger}
                  </label>
                  <input
                    type="number"
                    value={moistureThreshold}
                    onChange={(e) => setMoistureThreshold(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-mono dark:bg-slate-800 dark:border-slate-700"
                  />
                  <span className="text-[10px] text-slate-400">{t.settingsView.moistureHint}</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.settingsView.tempTrigger}
                  </label>
                  <input
                    type="number"
                    value={tempThreshold}
                    onChange={(e) => setTempThreshold(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-mono dark:bg-slate-800 dark:border-slate-700"
                  />
                  <span className="text-[10px] text-slate-400">{t.settingsView.tempHint}</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.settingsView.telemetryInterval}
                  </label>
                  <input
                    type="number"
                    value={telemetryInterval}
                    onChange={(e) => setTelemetryInterval(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-mono dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.settingsView.defaultWaterInterval}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={waterDays}
                    onChange={(e) => setWaterDays(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-mono dark:bg-slate-800 dark:border-slate-700"
                  />
                  <span className="text-[10px] text-slate-400">{t.settingsView.defaultWaterHint}</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.settingsView.defaultFertInterval}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={fertDays}
                    onChange={(e) => setFertDays(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-mono dark:bg-slate-800 dark:border-slate-700"
                  />
                  <span className="text-[10px] text-slate-400">{t.settingsView.defaultFertHint}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{t.settingsView.saveThresholdsBtn}</span>
                </button>
              </div>
            </form>
          )}

          {/* SECTION 5: LANGUAGE */}
          {activeSection === 'language' && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.settingsView.langTitle}
              </h2>
              <p className="text-xs text-slate-500">
                {t.settingsView.langSub}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {[
                  { id: 'en', name: 'English', native: 'English', desc: 'Standard international botanical interface' },
                  { id: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', desc: 'ಕರ್ನಾಟಕ ಮತ್ತು ಮುದ್ದೇನಹಳ್ಳಿ ಪ್ರಾಂತ್ಯ' },
                  { id: 'hi', name: 'Hindi', native: 'हिन्दी', desc: 'राष्ट्रीय संपर्क भाषा' },
                  { id: 'ta', name: 'Tamil', native: 'தமிழ்', desc: 'தமிழ்நாடு மற்றும் பாண்டிச்சேரி' },
                  { id: 'te', name: 'Telugu', native: 'తెలుగు', desc: 'పుట్టపర్తి మరియు ఆంధ్రప్రదేశ్ ప్రశాంతి నిలయం' }
                ].map((langItem) => (
                  <button
                    key={langItem.id}
                    onClick={() => {
                      const nextLang = langItem.id as Language;
                      onLanguageChange(nextLang);
                      showSuccess(`${translations[nextLang].settingsView.msgLangSwitched} (${langItem.native})`);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      language === langItem.id
                        ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 font-bold dark:bg-emerald-950/40 dark:text-emerald-200'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{langItem.native}</span>
                      <span className="text-[10px] font-mono text-slate-400 uppercase">{langItem.id}</span>
                    </div>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400 block mt-0.5">
                      {langItem.name}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-1">{langItem.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 6: SECURITY */}
          {activeSection === 'security' && (
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.settingsView.securityTitle}
              </h2>
              <p className="text-xs text-slate-500">
                {t.settingsView.securitySub}
              </p>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.settingsView.currentPassword}
                </label>
                <input
                  type="password"
                  required
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.settingsView.newPassword}
                  </label>
                  <input
                    type="password"
                    required
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.settingsView.confirmNewPassword}
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  {t.settingsView.updatePasswordBtn}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
