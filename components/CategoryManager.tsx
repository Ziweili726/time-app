
import React, { useState } from 'react';
import { Category } from '../types';
import { COLOR_PALETTES } from '../constants';
import { Plus, Trash2, X } from 'lucide-react';

interface CategoryManagerProps {
  categories: Category[];
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
}

const CategoryManager: React.FC<CategoryManagerProps> = ({ categories, setCategories }) => {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(COLOR_PALETTES[0].hex);
  const [newSubName, setNewSubName] = useState('');
  const [activeParentForSub, setActiveParentForSub] = useState<string | null>(null);

  const addParent = () => {
    if (!newName.trim()) return;
    const newCat: Category = {
      id: Date.now().toString(),
      name: newName,
      color: newColor,
      parentId: null
    };
    setCategories([...categories, newCat]);
    setNewName('');
  };

  const addSub = (parentId: string) => {
    if (!newSubName.trim()) return;
    const parent = categories.find(c => c.id === parentId);
    if (!parent) return;

    const siblings = categories.filter(c => c.parentId === parentId);
    
    // Cycle through distinct lightness and saturation tweaks for maximum contrast
    const variations = [
      { l: 75, s: 90 }, // Light & Vivid
      { l: 30, s: 80 }, // Dark & Saturated
      { l: 90, s: 70 }, // Pale
      { l: 15, s: 60 }, // Very Dark
      { l: 55, s: 95 }, // Mid & Ultra Vivid
      { l: 45, s: 40 }, // Muted
    ];
    
    const nextVar = variations[siblings.length % variations.length];
    const subColor = hexToHSLAdjusted(parent.color, nextVar.l, nextVar.s);

    const newCat: Category = {
      id: Date.now().toString(),
      name: newSubName,
      color: subColor,
      parentId
    };
    setCategories([...categories, newCat]);
    setNewSubName('');
    setActiveParentForSub(null);
  };

  const hexToHSLAdjusted = (hex: string, lightness: number, saturation: number) => {
    let r = 0, g = 0, b = 0;
    if (hex.length === 4) {
      r = parseInt(hex[1] + hex[1], 16);
      g = parseInt(hex[2] + hex[2], 16);
      b = parseInt(hex[3] + hex[3], 16);
    } else {
      r = parseInt(hex.substring(1, 3), 16);
      g = parseInt(hex.substring(3, 5), 16);
      b = parseInt(hex.substring(5, 7), 16);
    }
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0;
    if (max !== min) {
      const d = max - min;
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }

    const hslToHex = (h: number, s: number, l: number) => {
      s /= 100; l /= 100;
      let r, g, b;
      if (s === 0) {
        r = g = b = l;
      } else {
        const hue2rgb = (p: number, q: number, t: number) => {
          if (t < 0) t += 1;
          if (t > 1) t -= 1;
          if (t < 1/6) return p + (q - p) * 6 * t;
          if (t < 1/2) return q;
          if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
          return p;
        };
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1/3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1/3);
      }
      const toHex = (x: number) => {
        const hex = Math.round(x * 255).toString(16);
        return hex.length === 1 ? '0' + hex : hex;
      };
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    };

    return hslToHex(h, saturation, lightness);
  };

  const deleteCategory = (id: string) => {
    setCategories(prev => prev.filter(c => c.id !== id && c.parentId !== id));
  };

  const parents = categories.filter(c => !c.parentId);

  return (
    <div className="space-y-8 pb-10">
      <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200">
        <h2 className="text-2xl font-black mb-6 tracking-tight">管理你的标签</h2>
        
        <div className="bg-slate-50 p-6 rounded-3xl mb-8 border border-slate-100">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">创建新大类</h3>
          <div className="flex flex-col gap-6">
            <input 
              className="w-full px-5 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-base"
              placeholder="大类名称"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <div className="flex flex-wrap items-center gap-3">
              {COLOR_PALETTES.map(p => (
                <button
                  key={p.hex}
                  onClick={() => setNewColor(p.hex)}
                  className={`w-10 h-10 rounded-2xl transition-all shadow-sm ${newColor === p.hex ? 'scale-110 ring-4 ring-blue-100' : 'hover:scale-105'}`}
                  style={{ backgroundColor: p.hex }}
                  title={p.name}
                />
              ))}
            </div>
            <button 
              onClick={addParent}
              className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
            >
              <Plus size={20} /> 保存大类
            </button>
          </div>
        </div>

        <div className="space-y-6">
          {parents.map(parent => (
            <div key={parent.id} className="border border-slate-100 rounded-[2rem] p-6 hover:border-slate-200 transition-all">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-lg shadow-sm" style={{ backgroundColor: parent.color }} />
                  <span className="font-black text-lg text-slate-800">{parent.name}</span>
                </div>
                <button onClick={() => deleteCategory(parent.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                  <Trash2 size={18} />
                </button>
              </div>

              <div className="ml-4 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {categories.filter(c => c.parentId === parent.id).map(sub => (
                    <div key={sub.id} className="group flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-xl text-sm font-bold border border-slate-100">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sub.color }} />
                      <span className="text-slate-600">{sub.name}</span>
                      <button onClick={() => deleteCategory(sub.id)} className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  
                  {activeParentForSub === parent.id ? (
                    <div className="flex items-center gap-2">
                      <input 
                        autoFocus
                        className="px-4 py-1.5 text-base border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none w-32 font-bold"
                        placeholder="小类名"
                        value={newSubName}
                        onChange={(e) => setNewSubName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addSub(parent.id)}
                      />
                      <button onClick={() => addSub(parent.id)} className="text-blue-600 font-black text-sm px-2">确定</button>
                      <button onClick={() => setActiveParentForSub(null)} className="text-slate-300 text-sm">X</button>
                    </div>
                  ) : (
                    <button onClick={() => setActiveParentForSub(parent.id)} className="flex items-center gap-1 px-4 py-2 text-blue-600 bg-blue-50/50 hover:bg-blue-50 rounded-xl text-sm font-black transition-all">
                      <Plus size={16} /> 添加小类
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CategoryManager;
