
import React, { useState, useMemo, useEffect } from 'react';
import { DayLog, Category } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { analyzeTimeUsage } from '../geminiService';
import { 
  Sparkles, Loader2, BrainCircuit, Sunrise, Sunset, BarChart3, 
  ChevronRight, ChevronLeft, CalendarRange, History, MessageSquareQuote, 
  Flame, Trophy, ChevronDown, ChevronUp 
} from 'lucide-react';
import { GRID_START_HOUR } from '../constants';

interface StatsDashboardProps {
  logs: DayLog[];
  categories: Category[];
  initialDate: string;
}

type TimeRange = 'day' | 'week' | 'month' | 'year';
type ViewMode = 'stats' | 'reflections';

const PAGE_SIZE = 10;

const StatsDashboard: React.FC<StatsDashboardProps> = ({ logs, categories, initialDate }) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>('week');
  const [viewMode, setViewMode] = useState<ViewMode>('stats');
  const [expandedParentId, setExpandedParentId] = useState<string | null>(null);
  const [reflectionPage, setReflectionPage] = useState(0);
  
  // Internal view date to allow independent navigation in the stats tab
  const [internalViewDate, setInternalViewDate] = useState(initialDate);

  // Sync internal view date when external initialDate changes
  useEffect(() => {
    setInternalViewDate(initialDate);
  }, [initialDate]);

  // Handle navigation between periods
  const navigatePeriod = (direction: number) => {
    const d = new Date(internalViewDate);
    if (timeRange === 'day') {
      d.setDate(d.getDate() + direction);
    } else if (timeRange === 'week') {
      d.setDate(d.getDate() + (direction * 7));
    } else if (timeRange === 'month') {
      d.setMonth(d.getMonth() + direction);
    } else if (timeRange === 'year') {
      d.setFullYear(d.getFullYear() + direction);
    }
    setInternalViewDate(d.toLocaleDateString('sv-SE'));
    setAnalysisResult(null); 
  };

  const allReflections = useMemo(() => {
    return logs
      .filter(l => l.reflection && l.reflection.trim())
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [logs]);

  const memoryLog = useMemo(() => {
    if (allReflections.length === 0) return null;
    return allReflections[Math.floor(Math.random() * allReflections.length)];
  }, [allReflections]);

  const { filteredLogs, dateRangeText, subText } = useMemo(() => {
    const current = new Date(internalViewDate);
    let start = new Date(internalViewDate);
    let end = new Date(internalViewDate);
    
    if (timeRange === 'day') {
      start = new Date(internalViewDate);
      end = new Date(internalViewDate);
    } else if (timeRange === 'week') {
      const day = current.getDay();
      const diff = current.getDate() - (day === 0 ? 6 : day - 1);
      start = new Date(current.setDate(diff));
      end = new Date(start);
      end.setDate(start.getDate() + 6);
    } else if (timeRange === 'month') {
      start = new Date(current.getFullYear(), current.getMonth(), 1);
      end = new Date(current.getFullYear(), current.getMonth() + 1, 0);
    } else if (timeRange === 'year') {
      start = new Date(current.getFullYear(), 0, 1);
      end = new Date(current.getFullYear(), 11, 31);
    }

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    const filtered = logs.filter(log => {
      const d = new Date(log.date);
      return d >= start && d <= end;
    }).sort((a, b) => b.date.localeCompare(a.date));

    const formatDate = (d: Date) => d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
    
    let rangeText = "";
    let sub = "";
    if (timeRange === 'day') {
      rangeText = "当日数据";
      sub = internalViewDate;
    } else {
      rangeText = timeRange === 'week' ? "周统计" : timeRange === 'month' ? "月概览" : "年度统计";
      sub = `${formatDate(start)} - ${formatDate(end)}`;
    }

    return { filteredLogs: filtered, dateRangeText: rangeText, subText: sub };
  }, [logs, timeRange, internalViewDate]);

  const hierarchicalStats = useMemo(() => {
    const stats: Record<string, { mins: number, subs: Record<string, number> }> = {};
    filteredLogs.forEach(log => {
      log.slots.forEach(slotId => {
        if (!slotId) return;
        const cat = categories.find(c => c.id === slotId);
        if (!cat) return;
        const parentId = cat.parentId || cat.id;
        if (!stats[parentId]) stats[parentId] = { mins: 0, subs: {} };
        stats[parentId].mins += 15;
        if (cat.parentId) {
          stats[parentId].subs[cat.id] = (stats[parentId].subs[cat.id] || 0) + 15;
        } else {
          stats[parentId].subs['root'] = (stats[parentId].subs['root'] || 0) + 15;
        }
      });
    });
    const totalMins = Object.values(stats).reduce((sum, s) => sum + s.mins, 0);
    return Object.entries(stats).map(([parentId, data]) => {
      const parent = categories.find(c => c.id === parentId);
      return {
        id: parentId,
        name: parent?.name || '未知',
        hours: data.mins / 60,
        percentage: totalMins > 0 ? (data.mins / totalMins) * 100 : 0,
        color: parent?.color || '#94a3b8',
        subCategories: Object.entries(data.subs).map(([subId, subMins]) => {
          const sub = categories.find(c => c.id === subId);
          return {
            id: subId,
            name: sub?.name || '其它',
            hours: subMins / 60,
            percentage: data.mins > 0 ? (subMins / data.mins) * 100 : 0,
            color: sub?.color || parent?.color || '#cbd5e1'
          };
        }).sort((a, b) => b.hours - a.hours)
      };
    }).sort((a, b) => b.hours - a.hours);
  }, [filteredLogs, categories]);

  const paginatedReflections = useMemo(() => {
    const start = reflectionPage * PAGE_SIZE;
    return allReflections.slice(start, start + PAGE_SIZE);
  }, [allReflections, reflectionPage]);

  const maxPages = Math.ceil(allReflections.length / PAGE_SIZE);

  const daySummary = useMemo(() => {
    if (filteredLogs.length === 0) return null;
    let wakeTotal = 0, sleepTotal = 0, count = 0;
    filteredLogs.forEach(log => {
      const first = log.slots.findIndex(s => s !== '');
      const last = log.slots.length - 1 - [...log.slots].reverse().findIndex(s => s !== '');
      if (first !== -1) { 
        wakeTotal += (GRID_START_HOUR * 60 + first * 15); 
        sleepTotal += (GRID_START_HOUR * 60 + last * 15); 
        count++; 
      }
    });
    if (count === 0) return null;
    const format = (m: number) => {
      const h = Math.floor(m / 60) % 24;
      return `${String(h).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
    };
    return { avgWake: format(wakeTotal / count), avgSleep: format(sleepTotal / count) };
  }, [filteredLogs]);

  return (
    <div className="space-y-6 pb-24 max-w-2xl mx-auto">
      {/* 记忆横幅 */}
      {viewMode === 'stats' && memoryLog && (
        <div 
          onClick={() => { setViewMode('reflections'); setReflectionPage(0); }}
          className="group relative bg-gradient-to-br from-indigo-600 to-blue-700 p-6 rounded-[2.5rem] shadow-xl shadow-blue-200 cursor-pointer active:scale-[0.98] transition-all overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform"><Flame size={80} /></div>
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[9px] font-black text-white uppercase tracking-widest">时光记忆 · {memoryLog.date}</span>
            </div>
            <p className="text-white font-medium text-sm leading-relaxed line-clamp-2 italic">“ {memoryLog.reflection} ”</p>
            <div className="mt-4 flex items-center text-[10px] font-black text-white/70 uppercase gap-1">
              浏览所有感悟 <ChevronRight size={12} />
            </div>
          </div>
        </div>
      )}

      {/* 视图切换 */}
      <div className="flex items-center justify-between sticky top-[60px] z-30 bg-slate-50/80 backdrop-blur-md py-2">
        <div className="flex bg-slate-200/50 p-1 rounded-2xl border border-slate-200">
           <button onClick={() => setViewMode('stats')} className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all flex items-center gap-2 ${viewMode === 'stats' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}><BarChart3 size={14}/> 统计数据</button>
           <button onClick={() => { setViewMode('reflections'); setReflectionPage(0); }} className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all flex items-center gap-2 ${viewMode === 'reflections' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}><History size={14}/> 感悟回顾</button>
        </div>
        {viewMode === 'stats' && (
          <div className="flex gap-1">
            {(['day', 'week', 'month', 'year'] as TimeRange[]).map((range) => (
              <button key={range} onClick={() => setTimeRange(range)} className={`px-3 py-1.5 rounded-xl text-[9px] font-black transition-all ${timeRange === range ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'}`}>
                {range === 'day' ? '日' : range === 'week' ? '周' : range === 'month' ? '月' : '年'}
              </button>
            ))}
          </div>
        )}
      </div>

      {viewMode === 'stats' ? (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="px-2 flex items-center justify-between bg-white/40 backdrop-blur-sm p-4 rounded-3xl border border-slate-100">
            <div className="flex flex-col">
              <h3 className="text-xl font-black text-slate-800 tracking-tight">{dateRangeText}</h3>
              <div className="flex items-center gap-1.5 mt-0.5"><CalendarRange size={12} className="text-slate-400" /><p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">{subText}</p></div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => navigatePeriod(-1)} className="p-2 bg-white rounded-xl shadow-sm border border-slate-100 text-slate-400 hover:text-blue-600 active:scale-90 transition-all">
                <ChevronLeft size={20} />
              </button>
              <button onClick={() => navigatePeriod(1)} className="p-2 bg-white rounded-xl shadow-sm border border-slate-100 text-slate-400 hover:text-blue-600 active:scale-90 transition-all">
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          {daySummary && (
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm">
                <Sunrise size={18} className="text-orange-400 mb-2" />
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">平均醒来时间</p>
                <p className="text-2xl font-black text-slate-800">{daySummary.avgWake}</p>
              </div>
              <div className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm">
                <Sunset size={18} className="text-indigo-400 mb-2" />
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">平均休息时间</p>
                <p className="text-2xl font-black text-slate-800">{daySummary.avgSleep}</p>
              </div>
            </div>
          )}

          <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm">
            <h2 className="text-xs font-black mb-6 uppercase tracking-widest text-slate-400">时间投入分布</h2>
            <div className="h-[240px] w-full">
              {hierarchicalStats.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={hierarchicalStats.map(s => ({...s, value: s.hours}))} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value" stroke="none">
                      {hierarchicalStats.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', fontWeight: 'black', fontSize: '12px' }}/>
                  </PieChart>
                </ResponsiveContainer>
              ) : <div className="h-full flex items-center justify-center text-slate-300 italic text-xs font-black uppercase tracking-widest">该周期内无记录</div>}
            </div>
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
            <h2 className="text-xs font-black mb-6 uppercase tracking-widest text-slate-400 flex items-center gap-2"><Trophy size={14} className="text-yellow-500" /> 分类排行 (点击展开详情)</h2>
            <div className="space-y-4">
              {hierarchicalStats.map((stat) => (
                <div key={stat.id} className="group">
                  <div 
                    onClick={() => setExpandedParentId(expandedParentId === stat.id ? null : stat.id)}
                    className="space-y-2 cursor-pointer p-2 -mx-2 rounded-2xl hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex justify-between items-end">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: stat.color }} />
                        <span className="text-sm font-black text-slate-800">{stat.name}</span>
                        {stat.subCategories.length > 0 && (
                          expandedParentId === stat.id ? <ChevronUp size={14} className="text-slate-300"/> : <ChevronDown size={14} className="text-slate-300"/>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-black text-slate-900">{stat.hours.toFixed(1)}h</span>
                        <span className="text-[9px] font-black text-slate-300 ml-2">{stat.percentage.toFixed(0)}%</span>
                      </div>
                    </div>
                    <div className="h-2.5 w-full bg-slate-50 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${stat.percentage}%`, backgroundColor: stat.color }} />
                    </div>
                  </div>

                  {expandedParentId === stat.id && stat.subCategories.length > 0 && (
                    <div className="mt-3 ml-5 pl-4 border-l-2 border-slate-100 space-y-4 animate-in slide-in-from-top-2 duration-300 pb-2">
                      {stat.subCategories.map(sub => (
                        <div key={sub.id} className="space-y-1.5">
                          <div className="flex justify-between items-center text-[11px] font-bold">
                            <div className="flex items-center gap-2 text-slate-500">
                              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: sub.color }} />
                              {sub.name}
                            </div>
                            <span className="text-slate-400">{sub.hours.toFixed(1)}h ({sub.percentage.toFixed(0)}%)</span>
                          </div>
                          <div className="h-1 w-full bg-slate-50 rounded-full overflow-hidden">
                            <div className="h-full rounded-full bg-slate-200" style={{ width: `${sub.percentage}%`, backgroundColor: sub.color }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {hierarchicalStats.length === 0 && <p className="text-center text-slate-300 text-xs py-4 italic uppercase font-black">暂无排行数据</p>}
            </div>
          </div>

          <div className="bg-slate-900 p-8 rounded-[2.5rem] shadow-xl relative overflow-hidden group">
            <div className="absolute -bottom-10 -right-10 p-8 opacity-[0.05] group-hover:scale-110 transition-transform text-white"><BrainCircuit size={160} /></div>
            <div className="relative z-10">
              <div className="flex flex-col gap-6">
                <div>
                  <h2 className="text-white text-lg font-black mb-1 flex items-center gap-2"><Sparkles className="text-yellow-400" size={20} /> AI 智能习惯洞察</h2>
                  <p className="text-white/40 text-[10px] font-black uppercase tracking-widest">分析 {subText} 的表现</p>
                </div>
                <button 
                  disabled={isAnalyzing || filteredLogs.length === 0} 
                  onClick={handleAIAnalysis} 
                  className="w-full py-4 bg-white text-slate-900 font-black text-xs rounded-2xl shadow-lg active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                >
                  {isAnalyzing ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />} 生成周期分析报告
                </button>
              </div>
              {analysisResult && (
                <div className="mt-8 p-6 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 text-white/90 text-[13px] font-medium leading-relaxed prose prose-invert max-w-none">
                  {analysisResult}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
           <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl font-black text-slate-800 flex items-center gap-2"><History className="text-blue-500" /> 感悟回顾</h2>
              <div className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black">{allReflections.length} 篇</div>
           </div>
           
           <div className="space-y-4">
             {paginatedReflections.map(log => {
                const counts: Record<string, number> = {};
                log.slots.forEach(id => { if (id) counts[id] = (counts[id] || 0) + 1; });
                const topActivities = Object.entries(counts).sort((a,b) => b[1] - a[1]).slice(0, 3);
                return (
                  <div key={log.date} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-4">
                      <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-full">{log.date}</div>
                      <div className="flex items-center gap-1.5">
                        {topActivities.map(([id], i) => (
                          <div key={i} className="w-2 h-2 rounded-full" style={{ backgroundColor: categories.find(c => c.id === id)?.color || '#e2e8f0' }} />
                        ))}
                      </div>
                    </div>
                    <div className="relative">
                      <MessageSquareQuote className="absolute -top-2 -left-2 text-slate-50" size={32} />
                      <p className="text-sm text-slate-700 font-medium leading-relaxed pl-4 relative z-10">{log.reflection}</p>
                    </div>
                  </div>
                );
             })}

             {allReflections.length === 0 && (
               <div className="text-center py-20 bg-white rounded-[2rem] border border-dashed border-slate-200">
                 <p className="text-slate-300 text-xs font-black uppercase tracking-widest">暂无文字记录</p>
               </div>
             )}

             {/* 分页与快速跳转 */}
             {maxPages > 1 && (
               <div className="flex flex-col items-center gap-4 py-6">
                 <div className="flex items-center gap-4">
                    <button 
                      disabled={reflectionPage === 0}
                      onClick={() => { setReflectionPage(p => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-blue-600 disabled:opacity-30 transition-all active:scale-90"
                    >
                      <ChevronLeft size={20} />
                    </button>

                    <div className="relative group">
                      {/* Using text-base (16px) for the select element to prevent browser zooming on interaction */}
                      <select 
                        value={reflectionPage}
                        onChange={(e) => { setReflectionPage(Number(e.target.value)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                        className="appearance-none bg-slate-100 px-6 py-2.5 rounded-2xl text-base font-black text-slate-700 uppercase tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-100 cursor-pointer pr-10 border border-transparent hover:border-slate-200 transition-all"
                        style={{ fontSize: '16px' }}
                      >
                        {Array.from({ length: maxPages }, (_, i) => (
                          <option key={i} value={i}>第 {i + 1} / {maxPages} 页</option>
                        ))}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>

                    <button 
                      disabled={reflectionPage >= maxPages - 1}
                      onClick={() => { setReflectionPage(p => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-blue-600 disabled:opacity-30 transition-all active:scale-90"
                    >
                      <ChevronRight size={20} />
                    </button>
                 </div>
                 <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em]">快速翻页</p>
               </div>
             )}
           </div>
        </div>
      )}
    </div>
  );

  async function handleAIAnalysis() {
    if (filteredLogs.length === 0) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeTimeUsage(filteredLogs, categories); 
      setAnalysisResult(result);
    } catch (error) {
      setAnalysisResult("AI 分析失败。请检查网络或配置。");
    } finally { setIsAnalyzing(false); }
  }
};

export default StatsDashboard;
