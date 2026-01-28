
import React from 'react';
import { Category } from '../types';
import { GRID_START_HOUR } from '../constants';

interface TimeGridProps {
  slots: string[];
  categories: Category[];
  onSlotClick: (index: number) => void;
}

const TimeGrid: React.FC<TimeGridProps> = ({ slots, categories, onSlotClick }) => {
  const hours = Array.from({ length: 24 }, (_, i) => (i + GRID_START_HOUR) % 24);
  
  const categoryMap = categories.reduce((acc, cat) => {
    acc[cat.id] = cat.color;
    return acc;
  }, {} as Record<string, string>);

  return (
    <div className="grid grid-cols-1 gap-px bg-slate-100 border border-slate-200 rounded-xl overflow-hidden shadow-inner">
      {hours.map((hour, i) => (
        <div key={i} className="grid grid-cols-[38px_1fr] h-7 md:h-8 bg-white">
          {/* Hour Label */}
          <div className="flex items-center justify-center border-r border-slate-100 text-[8px] md:text-[10px] font-black text-slate-300 bg-slate-50/20 select-none">
            {String(hour).padStart(2, '0')}
          </div>
          
          {/* Quarter Slots */}
          <div className="grid grid-cols-4 gap-[0.5px] bg-slate-100">
            {[0, 1, 2, 3].map(quarter => {
              const slotIndex = i * 4 + quarter;
              const categoryId = slots[slotIndex];
              const color = categoryMap[categoryId] || 'transparent';
              
              return (
                <button
                  key={quarter}
                  onClick={() => onSlotClick(slotIndex)}
                  className="w-full h-full relative group transition-all duration-100 hover:z-10 hover:shadow-inner active:scale-95 flex items-center justify-center"
                  style={{ backgroundColor: color !== 'transparent' ? color : 'white' }}
                  title={`${hour}:${String(quarter * 15).padStart(2, '0')}`}
                >
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 flex items-center justify-center bg-black/5">
                    <span className="text-[6px] font-black text-black/10">
                      {quarter * 15}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

export default TimeGrid;
