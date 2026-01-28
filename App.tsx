
import React, { useState, useEffect, useMemo } from 'react';
import { Category, DayLog, SyncConfig } from './types';
import { INITIAL_CATEGORIES, TOTAL_SLOTS } from './constants';
import TimeGrid from './components/TimeGrid';
import CategoryManager from './components/CategoryManager';
import StatsDashboard from './components/StatsDashboard';
import { SupabaseService } from './supabaseService';
import { 
  Calendar, PieChart, Settings, ChevronLeft, ChevronRight, X, 
  Paintbrush, CalendarDays, Cloud, RefreshCw, Layers, RotateCcw, 
  UploadCloud, DownloadCloud, AlertCircle, ChevronDown
} from 'lucide-react';

const App: React.FC = () => {
  const getLocalDateStr = (date = new Date()) => {
    return date.toLocaleDateString('sv-SE');
  };

  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('chronos_categories');
    return saved ? JSON.parse(saved) : INITIAL_CATEGORIES;
  });

  const [logs, setLogs] = useState<Record<string, DayLog>>(() => {
    const saved = localStorage.getItem('chronos_logs');
    return saved ? JSON.parse(saved) : {};
  });

  const [syncConfig, setSyncConfig] = useState<SyncConfig>(() => {
    const saved = localStorage.getItem('chronos_sync');
    return saved ? JSON.parse(saved) : { url: '', key: '', enabled: false };
  });

  const [currentDate, setCurrentDate] = useState<string>(getLocalDateStr());
  const [activeTab, setActiveTab] = useState<'grid' | 'stats' | 'settings'>('grid');
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<string | null>(null);
  const [isTagPickerOpen, setIsTagPickerOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [viewingMonth, setViewingMonth] = useState(new Date());

  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => { localStorage.setItem('chronos_categories', JSON.stringify(categories)); }, [categories]);
  useEffect(() => { localStorage.setItem('chronos_logs', JSON.stringify(logs)); }, [logs]);
  useEffect(() => { localStorage.setItem('chronos_sync', JSON.stringify(syncConfig)); }, [syncConfig]);

  useEffect(() => {
    if (!syncConfig.enabled || !syncConfig.url || !syncConfig.key) return;
    const service = new SupabaseService(syncConfig);
    const timeoutId = setTimeout(async () => {
      setSyncStatus('syncing');
      try {
        await service.saveAll(logs, categories);
        setSyncStatus('success');
        setTimeout(() => setSyncStatus('idle'), 2000);
      } catch (err: any) {
        setSyncStatus('error');
        setErrorMessage(err.message);
      }
    }, 5000);
    return () => clearTimeout(timeoutId);
  }, [logs, categories, syncConfig.enabled]);

  const currentLog = useMemo(() => {
    return logs[currentDate] || { date: currentDate, slots: Array(TOTAL_SLOTS).fill(''), reflection: '' };
  }, [logs, currentDate]);

  const updateCurrentLog = (updates: Partial<DayLog>) => {
    setLogs(prev => ({ ...prev, [currentDate]: { ...currentLog, ...updates } }));
  };

  const isToday = currentDate === getLocalDateStr();
  const changeDate = (days: number) => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + days);
    setCurrentDate(getLocalDateStr(d));
  };

  const activeSubCategory = categories.find(c => c.id === selectedSubCategoryId);
  const activeParentId = activeSubCategory?.parentId || (activeSubCategory ? activeSubCategory.id : categories[0]?.id);
  const activeParent = categories.find(c => c.id === activeParentId && !c.parentId);
  const quickSubCategories = categories.filter(c => c.parentId === activeParentId);

  const calendarDays = useMemo(() => {
    const year = viewingMonth.getFullYear();
    const month = viewingMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const padding = firstDay === 0 ? 6 : firstDay - 1; 
    const days = [];
    for (let i = 0; i < padding; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i));
    return days;
  }, [viewingMonth]);

  const handleManualUpload = async () => {
    if (!syncConfig.url || !syncConfig.key) { alert('请先填写云端配置信息'); return; }
    setSyncStatus('syncing');
    try {
      const service = new SupabaseService(syncConfig);
      await service.saveAll(logs, categories);
      setSyncStatus('success');
      alert('备份成功！');
      setTimeout(() => setSyncStatus('idle'), 2000);
    } catch (e: any) { setSyncStatus('error'); alert(e.message); }
  };

  const handleManualDownload = async () => {
    if (!syncConfig.url || !syncConfig.key) { alert('请先填写云端配置信息'); return; }
    if (!confirm('确定要从云端恢复数据吗？')) return;
    setSyncStatus('syncing');
    try {
      const service = new SupabaseService(syncConfig);
      const data = await service.fetchAll();
      if (data) {
        setLogs(prev => ({ ...prev, ...data.logs }));
        setCategories(data.categories);
        setSyncStatus('success');
        alert('恢复成功！');
      }
      setTimeout(() => setSyncStatus('idle'), 2000);
    } catch (e: any) { setSyncStatus('error'); alert(e.message); }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 overflow-hidden">
      <header className="bg-white/80 backdrop-blur-lg border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-1">
          <button onClick={() => changeDate(-1)} className="p-2 text-slate-400 hover:text-slate-600 active:scale-90 transition-all"><ChevronLeft size={20} /></button>
          <button onClick={() => { setViewingMonth(new Date(currentDate)); setIsCalendarOpen(true); }} className="flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-2xl hover:bg-slate-200 active:scale-95 transition-all border border-slate-200/50">
            <CalendarDays size={16} className="text-blue-600" />
            <span className="text-sm font-black text-slate-800 tracking-tight">{isToday ? '今天' : currentDate}</span>
          </button>
          <button onClick={() => changeDate(1)} className="p-2 text-slate-400 hover:text-slate-600 active:scale-90 transition-all"><ChevronRight size={20} /></button>
        </div>
        <button onClick={() => setIsTagPickerOpen(true)} className="flex items-center gap-2 bg-slate-900 text-white pl-2 pr-4 py-1.5 rounded-full text-[10px] font-black shadow-lg shadow-slate-200 active:scale-95 transition-all">
          <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center"><Layers size={12} /></div>
          标签库
        </button>
      </header>

      <main className={`flex-1 overflow-y-auto p-4 no-scrollbar animate-in fade-in duration-500 transition-all ${activeTab === 'grid' ? (isTagPickerOpen ? 'pb-[50vh]' : 'pb-44') : 'pb-24'}`} key={currentDate}>
        {activeTab === 'grid' && (
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="bg-white p-4 rounded-[2rem] shadow-sm border border-slate-200">
              <TimeGrid slots={currentLog.slots} categories={categories} onSlotClick={(index) => {
                if (!selectedSubCategoryId) { setIsTagPickerOpen(true); return; }
                const newSlots = [...currentLog.slots];
                newSlots[index] = newSlots[index] === selectedSubCategoryId ? '' : selectedSubCategoryId;
                updateCurrentLog({ slots: newSlots });
              }} />
            </div>
            {/* Set font-size to 16px (text-base) to avoid iOS zoom-on-focus */}
            <textarea className="w-full min-h-[160px] p-5 bg-white border border-slate-200 rounded-[2rem] text-base font-medium outline-none focus:ring-2 focus:ring-blue-100 transition-all shadow-sm" placeholder="记录今日的高光时刻或反思..." value={currentLog.reflection} onChange={e => updateCurrentLog({ reflection: e.target.value })} />
            <div className="h-8" />
          </div>
        )}

        {activeTab === 'stats' && <StatsDashboard logs={Object.values(logs)} categories={categories} initialDate={currentDate} />}

        {activeTab === 'settings' && (
          <div className="max-w-xl mx-auto space-y-6">
            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200">
              <div className="flex items-center gap-4 mb-8">
                <div className={`p-4 rounded-2xl ${syncStatus === 'error' ? 'bg-red-50 text-red-500' : 'bg-blue-50 text-blue-500'}`}>
                  {syncStatus === 'syncing' ? <RefreshCw className="animate-spin" /> : syncStatus === 'error' ? <AlertCircle /> : <Cloud />}
                </div>
                <div>
                  <h2 className="font-black text-xl">云端数据中心</h2>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{errorMessage || (syncStatus === 'success' ? '数据已同步' : '使用 Supabase 存储数据')}</p>
                </div>
              </div>
              <div className="space-y-6">
                 <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl">
                    <div className="flex flex-col">
                        <span className="text-xs font-black text-slate-800">自动实时备份</span>
                        <span className="text-[10px] text-slate-400 font-bold">每 5 分钟自动更新</span>
                    </div>
                    <button onClick={() => setSyncConfig({ ...syncConfig, enabled: !syncConfig.enabled })} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${syncConfig.enabled ? 'bg-green-500' : 'bg-slate-200'}`}><span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${syncConfig.enabled ? 'translate-x-6' : 'translate-x-1'}`} /></button>
                 </div>
                 <div className="grid grid-cols-1 gap-3">
                    <input className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl text-base font-bold outline-none" placeholder="Project URL" value={syncConfig.url} onChange={e => setSyncConfig({...syncConfig, url: e.target.value})} />
                    <input type="password" title="Key" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl text-base font-bold outline-none" placeholder="Anon Key" value={syncConfig.key} onChange={e => setSyncConfig({...syncConfig, key: e.target.value})} />
                 </div>
                 <div className="grid grid-cols-2 gap-3 pt-2">
                    <button onClick={handleManualUpload} disabled={syncStatus === 'syncing'} className="flex flex-col items-center gap-2 py-4 bg-slate-900 text-white rounded-3xl font-black transition-all hover:bg-slate-800 active:scale-95 disabled:opacity-50"><UploadCloud size={20} /><span className="text-[10px] uppercase tracking-wider">上传至云端</span></button>
                    <button onClick={handleManualDownload} disabled={syncStatus === 'syncing'} className="flex flex-col items-center gap-2 py-4 bg-blue-600 text-white rounded-3xl font-black transition-all hover:bg-blue-700 active:scale-95 disabled:opacity-50"><DownloadCloud size={20} /><span className="text-[10px] uppercase tracking-wider">从云端下载</span></button>
                 </div>
              </div>
            </div>
            <CategoryManager categories={categories} setCategories={setCategories} />
          </div>
        )}
      </main>

      {/* 底部快速标签栏 (会随抽屉升高) */}
      {activeTab === 'grid' && (
        <div className={`fixed left-1/2 -translate-x-1/2 w-[94%] max-w-lg z-40 pointer-events-none transition-all duration-500 ease-in-out ${isTagPickerOpen ? 'bottom-[48vh]' : 'bottom-20'}`}>
          <div className="bg-white/95 backdrop-blur-xl border border-white/50 shadow-2xl rounded-3xl p-2 flex items-center gap-2 pointer-events-auto">
            <button onClick={() => setIsTagPickerOpen(!isTagPickerOpen)} className="flex-shrink-0 w-11 h-11 rounded-2xl flex items-center justify-center transition-all active:scale-90 shadow-sm" style={{ backgroundColor: activeParent?.color || '#cbd5e1' }}>
              {isTagPickerOpen ? <ChevronDown size={18} className="text-white" /> : <Paintbrush size={18} className="text-white" />}
            </button>
            <div className="h-6 w-[1px] bg-slate-200 mx-1" />
            <div className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar py-1 pr-2">
              {quickSubCategories.map(sub => (
                <button key={sub.id} onClick={() => setSelectedSubCategoryId(sub.id)} className={`flex-shrink-0 px-4 py-2.5 rounded-2xl text-[11px] font-black transition-all border ${selectedSubCategoryId === sub.id ? 'bg-slate-900 text-white border-slate-900 shadow-lg' : 'bg-slate-100/50 text-slate-600 border-transparent'}`}>
                  <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: sub.color }} />{sub.name}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 优化后的标签库 (Bottom Sheet) - 允许上方涂色 */}
      <div className={`fixed inset-0 z-[100] transition-all duration-500 ease-out pointer-events-none ${isTagPickerOpen ? 'pointer-events-auto' : ''}`}>
        <div className={`absolute inset-0 bg-slate-900/40 backdrop-blur-[1px] transition-opacity duration-500 ${isTagPickerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={() => setIsTagPickerOpen(false)} />
        <div className={`absolute bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md rounded-t-[3rem] shadow-2xl transition-transform duration-500 ease-in-out border-t border-slate-200 flex flex-col ${isTagPickerOpen ? 'translate-y-0 h-[45vh]' : 'translate-y-full h-[45vh]'}`}>
          <div className="h-1.5 w-12 bg-slate-200 rounded-full mx-auto my-4 cursor-pointer flex-shrink-0" onClick={() => setIsTagPickerOpen(false)} />
          <div className="flex justify-between items-center px-8 mb-2 flex-shrink-0">
            <h3 className="text-xl font-black text-slate-800">所有标签</h3>
            <button onClick={() => setIsTagPickerOpen(false)} className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 active:scale-90"><X size={16}/></button>
          </div>
          <div className="flex-1 overflow-y-auto px-8 pb-32 no-scrollbar">
            {categories.filter(c => !c.parentId).map(parent => (
              <div key={parent.id} className="mb-8">
                <div className="flex items-center gap-3 mb-4"><div className="w-1.5 h-6 rounded-full" style={{backgroundColor: parent.color}}/><h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">{parent.name}</h4></div>
                <div className="grid grid-cols-3 gap-3">
                  {categories.filter(c => c.parentId === parent.id).map(sub => (
                    <button key={sub.id} onClick={() => setSelectedSubCategoryId(sub.id)} className={`flex flex-col items-center gap-2 p-4 rounded-3xl transition-all border ${selectedSubCategoryId === sub.id ? 'bg-slate-900 border-slate-900 shadow-lg scale-105' : 'bg-slate-50 border-slate-50 hover:bg-slate-100'}`}><div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: sub.color }} /><span className={`text-[10px] font-black ${selectedSubCategoryId === sub.id ? 'text-white' : 'text-slate-700'}`}>{sub.name}</span></button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {isCalendarOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsCalendarOpen(false)} />
          <div className="relative w-full max-w-sm bg-white rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="bg-slate-50 p-6 flex items-center justify-between border-b border-slate-100">
              <button onClick={() => setViewingMonth(new Date(viewingMonth.getFullYear(), viewingMonth.getMonth() - 1, 1))} className="p-2 text-slate-400"><ChevronLeft size={20}/></button>
              <div className="text-center"><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{viewingMonth.getFullYear()}年</p><h4 className="text-lg font-black text-slate-800">{viewingMonth.getMonth() + 1}月</h4></div>
              <button onClick={() => setViewingMonth(new Date(viewingMonth.getFullYear(), viewingMonth.getMonth() + 1, 1))} className="p-2 text-slate-400"><ChevronRight size={20}/></button>
            </div>
            <div className="grid grid-cols-7 p-4 gap-1">
              {calendarDays.map((day, idx) => {
                if (!day) return <div key={idx} />;
                const dateStr = getLocalDateStr(day);
                const isSelected = dateStr === currentDate;
                return (<button key={idx} onClick={() => { setCurrentDate(dateStr); setIsCalendarOpen(false); }} className={`aspect-square flex items-center justify-center rounded-2xl text-xs font-black ${isSelected ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>{day.getDate()}</button>);
              })}
            </div>
            <div className="p-4 flex gap-2"><button onClick={() => setIsCalendarOpen(false)} className="flex-1 py-3 text-xs font-black text-slate-400">关闭</button><button onClick={() => { setCurrentDate(getLocalDateStr()); setIsCalendarOpen(false); }} className="flex-1 py-3 bg-slate-100 text-blue-600 rounded-2xl text-xs font-black">今天</button></div>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200 h-20 flex items-center justify-around z-[110] px-6">
        <button onClick={() => setActiveTab('grid')} className={`flex flex-col items-center gap-1.5 ${activeTab === 'grid' ? 'text-blue-600 scale-105' : 'text-slate-300'}`}><div className={`p-2 rounded-xl ${activeTab === 'grid' ? 'bg-blue-50' : ''}`}><Calendar size={22}/></div><span className="text-[9px] font-black uppercase tracking-tight">记录</span></button>
        <button onClick={() => setActiveTab('stats')} className={`flex flex-col items-center gap-1.5 ${activeTab === 'stats' ? 'text-blue-600 scale-105' : 'text-slate-300'}`}><div className={`p-2 rounded-xl ${activeTab === 'stats' ? 'bg-blue-50' : ''}`}><PieChart size={22}/></div><span className="text-[9px] font-black uppercase tracking-tight">分析</span></button>
        <button onClick={() => setActiveTab('settings')} className={`flex flex-col items-center gap-1.5 ${activeTab === 'settings' ? 'text-blue-600 scale-105' : 'text-slate-300'}`}><div className={`p-2 rounded-xl ${activeTab === 'settings' ? 'bg-blue-50' : ''}`}><Settings size={22}/></div><span className="text-[9px] font-black uppercase tracking-tight">设置</span></button>
      </nav>
    </div>
  );
};

export default App;
