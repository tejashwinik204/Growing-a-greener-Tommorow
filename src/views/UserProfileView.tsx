import React, { useState } from 'react';
import { 
  User as UserIcon, 
  Mail, 
  Phone, 
  Briefcase, 
  Calendar, 
  ShieldCheck, 
  Save, 
  CheckCircle2,
  TreePine,
  Activity,
  LogOut
} from 'lucide-react';
import { User, Language } from '../types';
import { translations } from '../i18n/translations';

interface UserProfileViewProps {
  currentUser: User;
  language: Language;
  onUpdateUser: (user: User) => void;
  onLogout?: () => void;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  currentUser,
  language,
  onUpdateUser,
  onLogout
}) => {
  const t = translations[language];

  const [name, setName] = useState(currentUser.name);
  const [email, setEmail] = useState(currentUser.email);
  const [phone, setPhone] = useState(currentUser.phone);
  const [department, setDepartment] = useState(currentUser.department);
  const [isSaved, setIsSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser({
      ...currentUser,
      name,
      email,
      phone,
      department
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
          {t.nav.userProfile}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t.profile.subtitle}
        </p>
      </div>

      {/* Profile Overview Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white font-bold text-2xl shadow-lg shadow-emerald-900/20">
            {currentUser.name.charAt(0)}
          </div>

          <div className="text-center sm:text-left space-y-1">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">
                {currentUser.name}
              </h2>
              <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${
                currentUser.role === 'admin' 
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                  : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
              }`}>
                <ShieldCheck className="h-3 w-3" />
                <span>
                  {currentUser.role === 'admin'
                    ? t.common.roleAdmin
                    : currentUser.role === 'manager'
                    ? t.common.roleManager
                    : t.common.roleWorker}
                </span>
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              {currentUser.department} · {t.profile.initiativeSuffix}
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                {currentUser.email}
              </span>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1">
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                {currentUser.phone}
              </span>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1 font-mono-nums">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {t.profile.memberSince} {currentUser.joinedDate}
              </span>
            </div>

            {onLogout && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{t.profile.signOutBtn}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Edit Profile Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {t.profile.updateDetailsHeading}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t.profile.fullName}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t.profile.email}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t.profile.phone}
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t.profile.department}
              </label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            {isSaved ? (
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                {t.profile.savedSuccess}
              </span>
            ) : <span />}

            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t.profile.saveChanges}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Activity Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs text-slate-400">{t.profile.statInspections}</span>
          <p className="text-2xl font-bold font-mono-nums text-slate-800 dark:text-slate-100 mt-1">0</p>
          <span className="text-[11px] text-slate-500">{t.profile.statInspectionsSub}</span>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs text-slate-400">{t.profile.statTasks}</span>
          <p className="text-2xl font-bold font-mono-nums text-slate-800 dark:text-slate-100 mt-1">0</p>
          <span className="text-[11px] text-slate-500">{t.profile.statTasksSub}</span>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs text-slate-400">{t.profile.statNodes}</span>
          <p className="text-2xl font-bold font-mono-nums text-slate-800 dark:text-slate-100 mt-1">0</p>
          <span className="text-[11px] text-slate-500">{t.profile.statNodesSub}</span>
        </div>
      </div>
    </div>
  );
};
