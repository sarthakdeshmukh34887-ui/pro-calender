import React, { useState, useEffect, memo, useRef, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Sun, Moon, X, Check, RotateCcw, Printer, Calendar as CalendarIcon, Trash2, Image as ImageIcon, AlertTriangle } from 'lucide-react';

/**
 * CONFIG & CONSTANTS
 */
const COLORS = [
  { name: 'Indigo', hex: '#6366F1' },
  { name: 'Emerald', hex: '#10B981' },
  { name: 'Orange', hex: '#F59E0B' },
  { name: 'Rose', hex: '#F43F5E' },
  { name: 'Sky', hex: '#0EA5E9' },
  { name: 'Slate', hex: '#475569' }
];

const UN_IMG = [
  '1506744038136-46273834b3fb', '1464822759023-fed622ff2c3b',
  '1470770841072-f978cf4d019e', '1441974231531-c6227db76b6e',
  '1472214103451-9374bd1c798e', '1501785887741-f671910eba16',
  '1500382017468-9049fed747ef', '1469474968028-56623f02e42e',
  '1447752875115-3a033fef759f', '1502082553048-f009c37129b9',
  '1475924156736-513f83eaa085', '1513151233558-d860c5398176'
];

const DayCell = memo(({ dayNum, isCurrentMonth, isToday, inSelection, dayEvents, onMouseDown, onMouseEnter }) => (
  <div className="p-1 h-full w-full">
    <div 
      onMouseDown={onMouseDown}
      onMouseEnter={onMouseEnter}
      className={`h-full w-full rounded-2xl border transition-all duration-200 flex flex-col p-2 select-none relative
        ${!isCurrentMonth ? 'bg-transparent border-transparent opacity-10 pointer-events-none' : 'cursor-pointer'}
        ${isCurrentMonth && !inSelection ? 'bg-white dark:bg-zinc-900/40 border-zinc-100 dark:border-zinc-800 hover:border-indigo-300 shadow-sm' : ''}
        ${inSelection ? 'bg-indigo-50 dark:bg-indigo-500/20 border-indigo-400 ring-2 ring-indigo-500/20 shadow-md scale-[0.98]' : ''}
      `}
    >
      {isCurrentMonth && (
        <>
          <span className={`text-[11px] font-black ${isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-400 dark:text-zinc-600'}`}>
            {dayNum}
          </span>
          <div className="flex flex-col gap-1 mt-1.5 overflow-hidden">
            {dayEvents.slice(0, 3).map(ev => (
              <div 
                key={ev.id} 
                className="h-4 w-full rounded-md flex items-center px-1.5 overflow-hidden border-l-2 shrink-0" 
                style={{ backgroundColor: `${ev.color}15`, borderColor: ev.color }}
              >
                <span className="text-[8px] font-bold truncate leading-none" style={{ color: ev.color }}>
                  {ev.title}
                </span>
              </div>
            ))}
            {dayEvents.length > 3 && <span className="text-[7px] font-bold text-zinc-400 px-1">+{dayEvents.length - 3} more</span>}
          </div>
        </>
      )}
    </div>
  </div>
));

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [currentDate, setCurrentDate] = useState(new Date());
  const [nextDate, setNextDate] = useState(new Date());
  const [isFlipped, setIsFlipped] = useState(false);
  const [events, setEvents] = useState(() => JSON.parse(localStorage.getItem('cal_v8') || '[]'));
  const [customPhotos, setCustomPhotos] = useState(() => JSON.parse(localStorage.getItem('cal_photos') || '{}'));
  
  const [time, setTime] = useState(new Date());
  const [selection, setSelection] = useState({ start: null, end: null, active: false });
  const [showPrompt, setShowPrompt] = useState(false);
  const [promptValue, setPromptValue] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLORS[0].hex);
  const [showUndo, setShowUndo] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  
  const prevStateRef = useRef(null); 
  const undoTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  const monthKey = `${currentDate.getFullYear()}-${currentDate.getMonth()}`;

  const monthEvents = useMemo(() => {
    const month = currentDate.getMonth();
    const year = currentDate.getFullYear();
    return events.filter(ev => {
      const d = new Date(ev.start);
      return d.getMonth() === month && d.getFullYear() === year;
    }).sort((a, b) => new Date(a.start) - new Date(b.start));
  }, [events, currentDate]);

  useEffect(() => {
    const ticker = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(ticker);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    isDarkMode ? root.classList.add('dark') : root.classList.remove('dark');
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('cal_v8', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem('cal_photos', JSON.stringify(customPhotos));
  }, [customPhotos]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomPhotos(prev => ({
          ...prev,
          [monthKey]: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const confirmSelection = () => {
    if (!promptValue.trim()) return;
    prevStateRef.current = [...events];
    const startTs = Math.min(selection.start, selection.end);
    const endTs = Math.max(selection.start, selection.end);
    const newEvent = {
      id: crypto.randomUUID(),
      title: promptValue,
      start: new Date(startTs).toISOString(),
      end: new Date(endTs).toISOString(),
      color: selectedColor
    };
    setEvents(prev => [...prev, newEvent]);
    triggerUndo();
    closePrompt();
  };

  const deleteEvent = (id) => {
    prevStateRef.current = [...events];
    setEvents(prev => prev.filter(e => e.id !== id));
    triggerUndo();
  };

  const deleteAllInMonth = () => {
    if (!confirmDeleteAll) {
      setConfirmDeleteAll(true);
      setTimeout(() => setConfirmDeleteAll(false), 3000);
      return;
    }
    prevStateRef.current = [...events];
    const month = currentDate.getMonth();
    const year = currentDate.getFullYear();
    setEvents(prev => prev.filter(ev => {
      const d = new Date(ev.start);
      return !(d.getMonth() === month && d.getFullYear() === year);
    }));
    setConfirmDeleteAll(false);
    triggerUndo();
  };

  const triggerUndo = () => {
    setShowUndo(true);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setShowUndo(false), 5000);
  };

  const closePrompt = () => {
    setSelection({ start: null, end: null, active: false });
    setShowPrompt(false);
    setPromptValue('');
  };

  const handleUndo = (e) => {
    e?.stopPropagation();
    if (prevStateRef.current) {
      setEvents(prevStateRef.current);
      prevStateRef.current = null;
      setShowUndo(false);
    }
  };

  const changeMonth = (dir) => {
    const target = new Date(currentDate.getFullYear(), currentDate.getMonth() + dir, 1);
    setNextDate(target);
    setIsFlipped(prev => !prev);
    setTimeout(() => setCurrentDate(target), 600);
  };

  useEffect(() => {
    const stopSelect = () => {
      setSelection(current => {
        if (current.active) {
          setShowPrompt(true);
          return { ...current, active: false };
        }
        return current;
      });
    };
    window.addEventListener('mouseup', stopSelect);
    return () => window.removeEventListener('mouseup', stopSelect);
  }, []);

  const CalendarFace = ({ date, side }) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date().setHours(0,0,0,0);
    
    const faceMonthKey = `${year}-${month}`;
    const bgImage = customPhotos[faceMonthKey] 
      ? `url(${customPhotos[faceMonthKey]})` 
      : `url('https://images.unsplash.com/photo-${UN_IMG[month]}?auto=format&fit=crop&w=1200&q=80')`;

    return (
      <div className={`absolute inset-0 w-full h-full bg-[#F8FAFC] dark:bg-[#0F172A] flex flex-col backface-hidden rounded-[2.5rem] overflow-hidden shadow-2xl transition-all duration-700 ${side === 'back' ? 'rotate-y-180' : ''}`}>
        <div className="h-1/5 bg-cover bg-center relative flex-shrink-0" style={{ backgroundImage: bgImage }}>
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-8 text-white">
                <h1 className="text-3xl font-black uppercase tracking-tighter drop-shadow-md">{new Intl.DateTimeFormat('en-US', { month: 'long' }).format(date)}</h1>
                <p className="text-[10px] font-bold tracking-widest opacity-60 uppercase">{year}</p>
            </div>
        </div>
        <div className="grid grid-cols-7 px-6 mt-4">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <div key={i} className="py-2 text-center text-[10px] font-black uppercase text-zinc-400 dark:text-zinc-600 tracking-tighter">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 grid-rows-6 flex-1 px-6 pb-8 select-none">
          {Array.from({ length: 42 }).map((_, i) => {
            const dayNum = i - firstDay + 1;
            const isCurrentMonth = i >= firstDay && i < firstDay + daysInMonth;
            const cellDate = isCurrentMonth ? new Date(year, month, dayNum).setHours(0,0,0,0) : null;
            const dayEvents = cellDate ? events.filter(ev => {
                const s = new Date(ev.start).setHours(0,0,0,0);
                const e = new Date(ev.end).setHours(0,0,0,0);
                return cellDate >= s && cellDate <= e;
            }) : [];

            return (
              <DayCell 
                key={`${side}-${i}`} 
                dayNum={dayNum} 
                isCurrentMonth={isCurrentMonth} 
                isToday={cellDate === today} 
                inSelection={isCurrentMonth && selection.start && cellDate >= Math.min(selection.start, selection.end) && cellDate <= Math.max(selection.start, selection.end)} 
                dayEvents={dayEvents} 
                onMouseDown={(e) => { if (isCurrentMonth) { e.preventDefault(); setSelection({ start: cellDate, end: cellDate, active: true }); }}} 
                onMouseEnter={() => { if (selection.active && isCurrentMonth) setSelection(prev => ({ ...prev, end: cellDate })); }} 
              />
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#EDF2F7] dark:bg-[#020617] transition-colors duration-500 p-4 lg:p-10 font-sans flex flex-col items-center justify-center overflow-hidden print:p-0 print:bg-white">
      <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
      
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-4 gap-8 h-[85vh]">
        
        <div className="lg:col-span-3 flex flex-col relative">
          <header className="flex justify-between items-center mb-6 px-4 h-16 relative print:hidden">
            <div className="flex gap-2 bg-white/50 dark:bg-zinc-800/50 p-1.5 rounded-2xl backdrop-blur-md border border-zinc-200 dark:border-zinc-700 shadow-sm">
              <button onClick={() => changeMonth(-1)} className="p-2 dark:text-white hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl transition-colors"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => changeMonth(1)} className="p-2 dark:text-white hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl transition-colors"><ChevronRight className="w-4 h-4" /></button>
            </div>

            {showPrompt && (
              <div className="absolute left-1/2 -translate-x-1/2 top-0 flex flex-col items-center gap-4 bg-white dark:bg-zinc-800 px-6 py-4 rounded-[2.5rem] shadow-2xl border border-indigo-100 dark:border-zinc-700 z-50 animate-in zoom-in-95">
                <div className="flex items-center gap-3">
                  <button onClick={closePrompt} className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"><X className="w-4 h-4" /></button>
                  <input autoFocus placeholder="Event name..." value={promptValue} onChange={e => setPromptValue(e.target.value)} onKeyDown={e => { if(e.key === 'Enter') confirmSelection(); if(e.key === 'Escape') closePrompt(); }} className="bg-transparent text-sm font-bold outline-none dark:text-white w-32" />
                  <button onClick={confirmSelection} className="p-2 bg-indigo-600 text-white rounded-full shadow-lg active:scale-95"><Check className="w-3.5 h-3.5" /></button>
                </div>
                <div className="flex gap-2">
                  {COLORS.map(c => (
                    <button key={c.hex} onClick={() => setSelectedColor(c.hex)} className={`w-4 h-4 rounded-full transition-all ${selectedColor === c.hex ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : 'opacity-40 hover:opacity-100'}`} style={{ backgroundColor: c.hex }} />
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => fileInputRef.current?.click()} className="p-3 bg-white dark:bg-zinc-800 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors" title="Change Background">
                <ImageIcon className="w-5 h-5 text-indigo-500" />
              </button>
              <button onClick={() => window.print()} className="p-3 bg-white dark:bg-zinc-800 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors">
                <Printer className="w-5 h-5 text-zinc-600 dark:text-zinc-300" />
              </button>
              <button onClick={() => setIsDarkMode(prev => !prev)} className="p-3 bg-white dark:bg-zinc-800 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors">
                {isDarkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-indigo-600" />}
              </button>
            </div>
          </header>

          <div className="flex-1 perspective-[2500px] relative print:perspective-none">
            <div className="w-full h-full relative transition-transform duration-[800ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] print:transform-none" style={{ transformStyle: 'preserve-3d', transform: `rotateY(${isFlipped ? 180 : 0}deg)` }}>
              <CalendarFace date={currentDate} side={isFlipped ? 'back' : 'front'} />
              {!isFlipped && <CalendarFace date={nextDate} side="back" />}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="hidden lg:flex flex-col bg-white/40 dark:bg-zinc-900/40 backdrop-blur-xl rounded-[2.5rem] border border-white/20 dark:border-zinc-800/50 p-6 shadow-xl overflow-hidden print:hidden">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-500/10 rounded-xl">
                <CalendarIcon className="w-5 h-5 text-indigo-500" />
              </div>
              <h2 className="font-black text-sm uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Agenda</h2>
            </div>
            {monthEvents.length > 0 && (
              <button 
                onClick={deleteAllInMonth}
                className={`p-2 rounded-xl transition-all flex items-center gap-2 group ${confirmDeleteAll ? 'bg-rose-500 text-white px-3' : 'hover:bg-rose-500/10 text-zinc-400 hover:text-rose-500'}`}
                title="Clear all events this month"
              >
                {confirmDeleteAll ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-black uppercase">Confirm?</span>
                  </>
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
            {monthEvents.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-4 opacity-30">
                <div className="w-12 h-12 rounded-full border-2 border-dashed border-zinc-400 mb-2" />
                <p className="text-[10px] font-bold uppercase tracking-tighter">No events scheduled</p>
              </div>
            ) : (
              monthEvents.map(ev => (
                <div key={ev.id} className="group flex flex-col p-4 bg-white dark:bg-zinc-800 rounded-3xl border border-zinc-100 dark:border-zinc-700/50 shadow-sm hover:shadow-md transition-all">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full" style={{ backgroundColor: `${ev.color}15`, color: ev.color }}>
                      {new Date(ev.start).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}
                    </span>
                    <button onClick={() => deleteEvent(ev.id)} className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-rose-500 transition-all">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <h3 className="font-bold text-zinc-800 dark:text-zinc-100 text-sm leading-tight">{ev.title}</h3>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-zinc-800">
             <div className="flex items-baseline gap-2 text-zinc-400 dark:text-zinc-500 select-none">
              <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-50">Live</span>
              <span className="text-lg font-bold tabular-nums font-mono">
                {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {showUndo && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-6 bg-zinc-900/95 backdrop-blur-xl text-white px-8 py-4 rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.3)] animate-in slide-in-from-bottom-10 duration-500 z-[9999] overflow-hidden">
          <div className="absolute bottom-0 left-0 h-1 bg-indigo-500 animate-[progress_5s_linear_forwards]" />
          <p className="text-[10px] font-black uppercase tracking-widest opacity-40">Updated</p>
          <button onClick={handleUndo} className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-400 px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 group">
            <RotateCcw className="w-3.5 h-3.5 group-active:rotate-[-180deg] transition-transform duration-500" /> Undo Action
          </button>
          <button onClick={() => setShowUndo(false)} className="opacity-40 hover:opacity-100"><X className="w-4 h-4" /></button>
        </div>
      )}
      
      <style>{`
        .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; } 
        .rotate-y-180 { transform: rotateY(180deg); }
        @keyframes progress { from { width: 100%; } to { width: 0%; } }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #6366f133; border-radius: 10px; }
        
        @media print {
          body { background: white !important; }
          .dark { background: white !important; }
          .lg\\:grid-cols-4 { grid-template-columns: 1fr !important; }
          .lg\\:col-span-3 { grid-column: span 1 / span 1 !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          .perspective-\\[2500px\\] { perspective: none !important; }
          .rotate-y-180 { transform: none !important; position: relative !important; }
          .backface-hidden { backface-visibility: visible !important; }
        }
      `}</style>
    </div>
  );
}