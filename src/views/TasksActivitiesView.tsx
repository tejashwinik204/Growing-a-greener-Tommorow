import React, { useState } from 'react';
import { 
  CheckSquare, 
  Plus, 
  Calendar, 
  User, 
  Droplets, 
  Sparkles, 
  Bug, 
  Scissors, 
  RefreshCw, 
  Search, 
  Trash2, 
  Check, 
  Clock, 
  AlertCircle,
  X,
  Sprout
} from 'lucide-react';
import { Task, TaskActivityType, TaskPriority, TaskStatus, TeamMember, Plant, Language } from '../types';
import { translations } from '../i18n/translations';

interface TasksActivitiesViewProps {
  tasks: Task[];
  teamMembers: TeamMember[];
  plants?: Plant[];
  language: Language;
  onSaveTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
}

export const TasksActivitiesView: React.FC<TasksActivitiesViewProps> = ({
  tasks,
  teamMembers,
  plants = [],
  language,
  onSaveTask,
  onDeleteTask
}) => {
  const t = translations[language];

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [activityFilter, setActivityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeTaskDetail, setActiveTaskDetail] = useState<Task | null>(null);

  // New Task Form State
  const [formTitle, setFormTitle] = useState('');
  const [formActivity, setFormActivity] = useState<TaskActivityType>('watering');
  const [formZone, setFormZone] = useState('zone-a');
  const [formPlantId, setFormPlantId] = useState('');
  const [formWorkerEmail, setFormWorkerEmail] = useState(teamMembers[0]?.email || 'worker@prematharu.org');
  const [formDueDate, setFormDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [formPriority, setFormPriority] = useState<TaskPriority>('medium');
  const [formNotes, setFormNotes] = useState('');

  const getActivityIcon = (type: TaskActivityType) => {
    switch (type) {
      case 'watering': return <Droplets className="h-4 w-4 text-blue-600" />;
      case 'fertilization': return <Sparkles className="h-4 w-4 text-emerald-600" />;
      case 'weed_removal': return <Scissors className="h-4 w-4 text-amber-600" />;
      case 'pest_control': return <Bug className="h-4 w-4 text-rose-600" />;
      case 'plant_inspection': return <Sprout className="h-4 w-4 text-teal-600" />;
      case 'pruning': return <Scissors className="h-4 w-4 text-purple-600" />;
      case 'replanting': return <RefreshCw className="h-4 w-4 text-indigo-600" />;
    }
  };

  const handleStatusToggle = (task: Task) => {
    let nextStatus: TaskStatus = 'in_progress';
    if (task.status === 'pending') nextStatus = 'in_progress';
    else if (task.status === 'in_progress') nextStatus = 'completed';
    else nextStatus = 'pending';

    const updated: Task = {
      ...task,
      status: nextStatus,
      completedAt: nextStatus === 'completed' ? new Date().toISOString() : undefined
    };
    onSaveTask(updated);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    const assigned = teamMembers.find(m => m.email === formWorkerEmail) || {
      name: 'Kavitha Narayanan',
      email: formWorkerEmail,
      role: 'Field Supervisor'
    };

    const newTask: Task = {
      id: `tsk-${Date.now()}`,
      title: formTitle,
      activityType: formActivity,
      plantationId: '',
      zoneId: formZone,
      plantId: formPlantId ? formPlantId.toUpperCase() : undefined,
      assignedWorker: {
        name: assigned.name,
        email: assigned.email,
        role: assigned.role === 'admin' ? 'Administrator' : 'Field Supervisor'
      },
      dueDate: formDueDate,
      priority: formPriority,
      status: 'pending',
      notes: formNotes,
      createdAt: new Date().toISOString()
    };

    onSaveTask(newTask);
    setIsAddModalOpen(false);
    setFormTitle('');
    setFormNotes('');
  };

  const filteredTasks = tasks.filter(task => {
    const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
    const matchesActivity = activityFilter === 'all' || task.activityType === activityFilter;
    const matchesSearch = 
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.assignedWorker.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (task.plantId && task.plantId.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesStatus && matchesActivity && matchesSearch;
  });

  const getPriorityLabel = (priority: TaskPriority) => {
    switch (priority) {
      case 'urgent': return t.common.urgent;
      case 'high': return t.common.high;
      case 'medium': return t.common.medium;
      case 'low': return t.common.low;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
            {t.nav.tasksActivities}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.tasksView.subtitle}
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>{t.tasksView.dispatchBtn}</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.tasksView.searchPlaceholder}
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {/* Status Tabs */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg dark:bg-slate-800 shrink-0">
          {[
            { id: 'all', label: `${t.common.all} (${tasks.length})` },
            { id: 'pending', label: `${t.common.pending} (${tasks.filter(tk => tk.status === 'pending').length})` },
            { id: 'in_progress', label: `${t.common.inProgress} (${tasks.filter(tk => tk.status === 'in_progress').length})` },
            { id: 'completed', label: `${t.common.completed} (${tasks.filter(tk => tk.status === 'completed').length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                statusFilter === tab.id
                  ? 'bg-white text-emerald-950 font-bold shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Activity Select */}
        <select
          value={activityFilter}
          onChange={(e) => setActivityFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 shrink-0"
        >
          <option value="all">{t.tasksView.allActivities}</option>
          <option value="watering">{t.activities.watering}</option>
          <option value="fertilization">{t.activities.fertilization}</option>
          <option value="weed_removal">{t.activities.weed_removal}</option>
          <option value="pest_control">{t.activities.pest_control}</option>
          <option value="plant_inspection">{t.activities.plant_inspection}</option>
          <option value="pruning">{t.activities.pruning}</option>
          <option value="replanting">{t.activities.replanting}</option>
        </select>
      </div>

      {/* Task Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTasks.map((task) => {
          const isCompleted = task.status === 'completed';
          const isInProgress = task.status === 'in_progress';

          return (
            <div
              key={task.id}
              className={`rounded-xl border p-4.5 transition-all flex flex-col justify-between ${
                isCompleted 
                  ? 'border-slate-200 bg-slate-50/50 text-slate-500 dark:border-slate-800 dark:bg-slate-900/40' 
                  : 'border-slate-200 bg-white hover:border-emerald-500 shadow-2xs dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="space-y-3">
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
                      {getActivityIcon(task.activityType)}
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {t.activities[task.activityType] || task.activityType.replace('_', ' ')}
                      </span>
                      <h3 className={`text-xs font-bold leading-snug line-clamp-2 ${isCompleted ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
                        {task.title}
                      </h3>
                    </div>
                  </div>

                  <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md shrink-0 ${
                    task.priority === 'urgent' ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' :
                    task.priority === 'high' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' :
                    'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}>
                    {getPriorityLabel(task.priority)}
                  </span>
                </div>

                {/* Notes */}
                {task.notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {task.notes}
                  </p>
                )}

                {/* Details Meta */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <span className="flex items-center gap-1">
                    <User className="h-3 w-3 text-slate-400" />
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{task.assignedWorker.name}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="flex items-center gap-1 font-mono-nums">
                    <Calendar className="h-3 w-3 text-slate-400" />
                    {t.tasksView.duePrefix} {task.dueDate}
                  </span>
                  {task.plantId && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{task.plantId}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Status Action Footer */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <button
                  onClick={() => handleStatusToggle(task)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    isCompleted
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : isInProgress
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>
                    {isCompleted ? t.common.completed : isInProgress ? t.common.inProgress : t.tasksView.markInProgress}
                  </span>
                </button>

                <button
                  onClick={() => onDeleteTask(task.id)}
                  className="rounded-md p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors dark:hover:bg-rose-950/40"
                  title={t.common.delete}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredTasks.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <CheckSquare className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600 mb-2" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">{t.tasksView.noTasksTitle}</h3>
          <p className="text-xs text-slate-500 mt-1">{t.tasksView.noTasksDesc}</p>
        </div>
      )}

      {/* Add Task Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.tasksView.modalTitle}
              </h2>
              <p className="text-xs text-slate-500">
                {t.tasksView.modalSubtitle}
              </p>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.tasksView.taskTitleLabel}
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder={t.tasksView.taskTitlePlaceholder}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.tasksView.activityTypeLabel}
                  </label>
                  <select
                    value={formActivity}
                    onChange={(e) => setFormActivity(e.target.value as TaskActivityType)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="watering">{t.activities.watering}</option>
                    <option value="fertilization">{t.activities.fertilization}</option>
                    <option value="weed_removal">{t.activities.weed_removal}</option>
                    <option value="pest_control">{t.activities.pest_control}</option>
                    <option value="plant_inspection">{t.activities.plant_inspection}</option>
                    <option value="pruning">{t.activities.pruning}</option>
                    <option value="replanting">{t.activities.replanting}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.tasksView.priorityLabel}
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as TaskPriority)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="low">{t.tasksView.prioLow}</option>
                    <option value="medium">{t.tasksView.prioMedium}</option>
                    <option value="high">{t.tasksView.prioHigh}</option>
                    <option value="urgent">{t.tasksView.prioUrgent}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.tasksView.assignWorkerLabel}
                  </label>
                  <select
                    value={formWorkerEmail}
                    onChange={(e) => setFormWorkerEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {teamMembers.map(m => (
                      <option key={m.id} value={m.email}>{m.name} ({m.designation})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.tasksView.dueDateLabel}
                  </label>
                  <input
                    type="date"
                    required
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.tasksView.targetZoneLabel}
                  </label>
                  <select
                    value={formZone}
                    onChange={(e) => setFormZone(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="zone-a">Zone A - ESP32-PREMA-Z1</option>
                    <option value="zone-b">Zone B - ESP32-PREMA-Z2</option>
                    <option value="zone-c">Zone C - ESP32-PREMA-Z3</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.tasksView.registeredPlantOpt}
                  </label>
                  {plants.length > 0 ? (
                    <select
                      value={formPlantId}
                      onChange={(e) => setFormPlantId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="">{t.tasksView.generalAllPlants}</option>
                      {plants.map((pl) => (
                        <option key={pl.id} value={pl.id}>
                          {pl.id} – {pl.species}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={formPlantId}
                      onChange={(e) => setFormPlantId(e.target.value)}
                      placeholder="e.g. PT-NEEM-101"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.tasksView.instructionsLabel}
                </label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder={t.tasksView.instructionsPlaceholder}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
                >
                  {t.tasksView.dispatchSubmitBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
