import React from 'react';

export const DayCell = ({ 
  dayNum, 
  isCurrentMonth, 
  isToday, 
  inSelection, 
  dayEvents, 
  onMouseDown, 
  onMouseEnter, 
  onMouseUp 
}) => {
  return (
    <div 
      onMouseDown={onMouseDown}
      onMouseEnter={onMouseEnter}
      onMouseUp={onMouseUp}
      className={`
        relative flex flex-col gap-1 p-2 min-h-[100px] transition-all duration-300 group
        ${!isCurrentMonth ? 'bg-zinc-100/50 dark:bg-white/2 opacity-10 pointer-events-none' : 'bg-white dark:bg-zinc-900 cursor-cell'}
        ${inSelection ? 'bg-indigo-500/10 dark:bg-indigo-400/20' : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'}
      `}
    >
      {isCurrentMonth && (
        <>
          <div className="flex justify-between items-start">
            <span className={`
              text-xs font-black w-6 h-6 flex items-center justify-center rounded-lg transition-colors
              ${isToday ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/40' : 'text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white'}
            `}>
              {dayNum}
            </span>
          </div>

          <div className="flex flex-col gap-1.5 mt-2 overflow-hidden">
            {dayEvents.map((ev, i) => (
              <div 
                key={ev.id} 
                className="h-5 w-full rounded-md text-[9px] font-bold text-white px-2 flex items-center truncate shadow-sm transform hover:scale-[1.02] transition-transform"
                style={{ backgroundColor: ev.color }}
              >
                {ev.title}
              </div>
            ))}
          </div>

          {isToday && (
            <div className="absolute bottom-2 right-2 w-1 h-1 bg-indigo-600 rounded-full animate-ping" />
          )}
        </>
      )}
    </div>
  );
};