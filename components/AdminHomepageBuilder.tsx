
import React, { useState } from 'react';
import { HomepageSection, NewsArticle, SectionType, NavItem } from '../types';
import { Plus, Trash2, ArrowUp, ArrowDown, Settings, Layout, Search, Check, RotateCcw, Eye, X, Image as ImageIcon, Grid, List, Type, MousePointer2, Filter, Calendar, Zap, Lock, MinusCircle, PlusCircle, Palette, ArrowRightLeft } from 'lucide-react';
import { DEFAULT_HOMEPAGE_LAYOUT } from '../services/constants';

interface AdminHomepageBuilderProps {
  layout: HomepageSection[];
  articles: NewsArticle[];
  navigation: NavItem[];
  onChange: (newLayout: HomepageSection[]) => void;
}

const BLOCK_TYPES = [
    { type: 'hero_classic', label: 'Hero Clásico', icon: Layout, desc: '1 Noticia Gigante' },
    { type: 'hero_modern', label: 'Hero Moderno', icon: ImageIcon, desc: 'Imagen + Texto Lateral' },
    { type: 'grid_3', label: 'Fila Dinámica', icon: Grid, desc: '1-4 columnas auto-ajustables' },
    { type: 'carousel', label: 'Carrusel', icon: Layout, desc: 'Deslizador ilimitado' },
    { type: 'list_compact', label: 'Lista Lateral', icon: List, desc: 'Lista vertical compacta' },
    { type: 'banner', label: 'Banner Título', icon: Type, desc: 'Separador de texto' },
];

const getContrastColor = (hexColor: string) => {
    if (!hexColor || !hexColor.startsWith('#')) return 'black';
    const r = parseInt(hexColor.substr(1, 2), 16);
    const g = parseInt(hexColor.substr(3, 2), 16);
    const b = parseInt(hexColor.substr(5, 2), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? 'black' : 'white';
};

const AdminHomepageBuilder: React.FC<AdminHomepageBuilderProps> = ({ layout, articles, navigation, onChange }) => {
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [activeSettingsId, setActiveSettingsId] = useState<string | null>(null);
  const [articleSelector, setArticleSelector] = useState<{ sectionId: string, slotIndex: number } | null>(null);
  const [articleSearch, setArticleSearch] = useState('');

  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterSubCategory, setFilterSubCategory] = useState('');

  const addSection = (type: SectionType) => {
      let defaultArticleIds: string[] = [];
      if (type === 'grid_3') defaultArticleIds = []; 
      if (type === 'carousel') defaultArticleIds = ['', '', '', '', ''];
      if (type === 'hero_classic' || type === 'hero_modern') defaultArticleIds = [''];
      if (type === 'list_compact') defaultArticleIds = ['', '']; 

      const newSection: HomepageSection = {
          id: `section-${Date.now()}`,
          type: type as SectionType,
          title: type === 'banner' ? 'NUEVA SECCIÓN' : '',
          articleIds: defaultArticleIds,
          settings: {
              autoFill: false, 
              count: defaultArticleIds.length,
              categoryFilter: '',
              subCategoryFilter: '',
              backgroundColor: '#FFFFFF', 
              invertLayout: false,
              invertedSlots: []
          }
      };
      onChange([...layout, newSection]);
  };

  const removeSection = (id: string) => {
      onChange(layout.filter(s => s.id !== id));
      if (selectedSectionId === id) setSelectedSectionId(null);
      if (activeSettingsId === id) setActiveSettingsId(null);
  };

  const moveSection = (index: number, direction: 'up' | 'down') => {
      const newLayout = [...layout];
      if (direction === 'up') {
          if (index === 0) return;
          [newLayout[index - 1], newLayout[index]] = [newLayout[index], newLayout[index - 1]];
      } else {
          if (index === newLayout.length - 1) return;
          [newLayout[index + 1], newLayout[index]] = [newLayout[index], newLayout[index + 1]];
      }
      onChange(newLayout);
  };

  const updateSectionTitle = (id: string, title: string) => {
      onChange(layout.map(s => s.id === id ? { ...s, title } : s));
  };

  const updateSectionSettings = (id: string, newSettings: Partial<HomepageSection['settings']>) => {
      onChange(layout.map(s => {
          if (s.id === id) {
              const currentSettings = s.settings || {};
              return { ...s, settings: { ...currentSettings, ...newSettings } };
          }
          return s;
      }));
  };

  const addSlot = (sectionId: string) => {
      const section = layout.find(s => s.id === sectionId);
      if(!section) return;
      const newIds = [...(section.articleIds || [])];
      
      if (section.type === 'grid_3' && newIds.length >= 4) return;

      newIds.push('');
      const newSettings = { ...(section.settings || {}), count: newIds.length };
      onChange(layout.map(s => s.id === sectionId ? {...s, articleIds: newIds, settings: newSettings} : s));
  };

  const removeSlot = (sectionId: string, index: number) => {
      const section = layout.find(s => s.id === sectionId);
      if(!section) return;
      const newIds = [...(section.articleIds || [])];
      newIds.splice(index, 1);

      let newInvertedSlots = [...(section.settings?.invertedSlots || [])];
      newInvertedSlots = newInvertedSlots.filter(i => i !== index);
      newInvertedSlots = newInvertedSlots.map(i => i > index ? i - 1 : i);

      const newSettings = { 
          ...(section.settings || {}), 
          count: newIds.length,
          invertedSlots: newInvertedSlots
      };

      onChange(layout.map(s => s.id === sectionId ? {...s, articleIds: newIds, settings: newSettings} : s));
  };

  const insertSection = (index: number) => {
      const type = 'grid_3';
      const newSection: HomepageSection = {
          id: `section-${Date.now()}`,
          type: type,
          title: '',
          articleIds: [],
          settings: {
              autoFill: false, 
              count: 0,
              categoryFilter: '',
              subCategoryFilter: '',
              backgroundColor: '#FFFFFF'
          }
      };
      
      const newLayout = [...layout];
      newLayout.splice(index + 1, 0, newSection);
      onChange(newLayout);
  };

  const toggleSlotInvert = (sectionId: string, index: number) => {
      const section = layout.find(s => s.id === sectionId);
      if(!section) return;
      
      let currentInverted = section.settings?.invertedSlots || [];
      if (currentInverted.includes(index)) {
          currentInverted = currentInverted.filter(i => i !== index);
      } else {
          currentInverted = [...currentInverted, index];
      }

      updateSectionSettings(sectionId, { invertedSlots: currentInverted });
  };

  const handleSlotClick = (sectionId: string, index: number) => {
      setArticleSelector({ sectionId, slotIndex: index });
      setArticleSearch('');
      setSortOrder('desc');
      setFilterCategory('');
      setFilterSubCategory('');
  };

  const selectArticle = (article: NewsArticle) => {
      if (!articleSelector) return;
      
      const section = layout.find(s => s.id === articleSelector.sectionId);
      if (!section) return;

      const newArticleIds = [...(section.articleIds || [])];
      while(newArticleIds.length <= articleSelector.slotIndex) {
          newArticleIds.push('');
      }
      newArticleIds[articleSelector.slotIndex] = article.id;
      
      onChange(layout.map(s => s.id === articleSelector.sectionId ? { ...s, articleIds: newArticleIds } : s));
      setArticleSelector(null);
  };

  const renderArticleSlot = (section: HomepageSection, index: number, className: string) => {
      const articleId = section.articleIds?.[index];
      const article = articles.find(a => a.id === articleId);

      if (article) {
          return (
              <div 
                onClick={() => handleSlotClick(section.id, index)}
                className={`relative group cursor-pointer border-2 border-transparent hover:border-news-red transition-all ${className}`}
              >
                  <div className="absolute top-2 right-2 z-20 opacity-0 group-hover:opacity-100 bg-black text-white text-xs px-2 py-1 rounded shadow pointer-events-none">
                      Cambiar Noticia
                  </div>
                  <div className="w-full h-full bg-white relative overflow-hidden">
                      {article.imageUrl && <img src={article.imageUrl} className="w-full h-full object-cover opacity-50 group-hover:opacity-100 transition-opacity" alt="" />}
                      <div className="absolute bottom-0 left-0 w-full p-2 bg-gradient-to-t from-black/80 to-transparent">
                          <p className="text-[10px] font-bold text-white line-clamp-2" dangerouslySetInnerHTML={{__html: article.headline}}></p>
                      </div>
                  </div>
              </div>
          );
      }

      return (
          <div 
            onClick={() => handleSlotClick(section.id, index)}
            className={`border-2 border-dashed border-gray-300 bg-gray-50 hover:bg-gray-100 hover:border-news-red cursor-pointer flex flex-col items-center justify-center text-gray-400 transition-colors gap-2 group ${className}`}
          >
              <Plus size={24} className="group-hover:text-news-red" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-center">Seleccionar</span>
          </div>
      );
  };

  const getFilteredArticles = () => {
    return articles
        .filter(a => {
            const matchesSearch = (a.headline || '').toLowerCase().includes(articleSearch.toLowerCase());
            const matchesCategory = filterCategory ? a.category === filterCategory : true;
            const matchesSubCategory = filterSubCategory ? a.subCategory === filterSubCategory : true;
            return matchesSearch && matchesCategory && matchesSubCategory;
        })
        .sort((a, b) => {
            const dateA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
            const dateB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
            return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
        });
  };

  const currentCategoryObj = navigation.find(n => n.label === filterCategory);

  return (
    <div className="flex h-full bg-gray-100">
        <div className="w-64 bg-white border-r border-gray-200 flex flex-col shrink-0 z-20 shadow-lg">
            <div className="p-4 border-b border-gray-100">
                <h4 className="font-bold uppercase tracking-widest text-xs text-black mb-1">Caja de Herramientas</h4>
                <p className="text-[10px] text-gray-400">Pulsa para añadir</p>
            </div>
            
            <div className="p-4 space-y-3 overflow-y-auto flex-grow">
                {BLOCK_TYPES.map(block => (
                    <button
                        key={block.type}
                        onClick={() => addSection(block.type as SectionType)}
                        className="w-full flex items-center gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg hover:border-black hover:shadow-md transition-all text-left group"
                    >
                        <div className="bg-white p-2 rounded border border-gray-200 group-hover:border-black text-gray-500 group-hover:text-black">
                            <block.icon size={18} />
                        </div>
                        <div>
                            <span className="block text-xs font-bold uppercase group-hover:text-news-red transition-colors">{block.label}</span>
                            <span className="block text-[9px] text-gray-400">{block.desc}</span>
                        </div>
                        <Plus size={14} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                ))}
            </div>
        </div>

        <div className="flex-grow flex flex-col relative overflow-hidden">
            <div className="h-16 border-b border-gray-100 flex items-center justify-center bg-white shrink-0 sticky top-0 z-10 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-[0.5em] text-gray-300">Editor de Portada</span>
            </div>

            <div id="builder-canvas" className="overflow-y-auto flex-grow p-8">
                <div className="max-w-4xl mx-auto bg-white min-h-[800px] shadow-xl border border-gray-200 relative">
                    <div className="p-8 space-y-2">
                        {layout.map((section, index) => {
                            const currentCategory = navigation.find(n => n.label === section.settings?.categoryFilter);
                            const bgColor = section.settings?.backgroundColor || '#FFFFFF';
                            const textColor = getContrastColor(bgColor);
                            const invert = section.settings?.invertLayout || false;
                            const isSettingsOpen = activeSettingsId === section.id;
                            
                            let finalBgColor = bgColor;
                            if (bgColor === 'white') finalBgColor = '#FFFFFF';
                            else if (bgColor === 'gray') finalBgColor = '#F3F4F6';
                            else if (bgColor === 'black') finalBgColor = '#000000';
                            else if (bgColor === 'red') finalBgColor = '#FF3D00';

                            const textClass = textColor === 'white' ? 'text-white' : 'text-black';
                            const placeholderClass = textColor === 'white' ? 'placeholder-white/50' : 'placeholder-gray-400';

                            const displaySlots = (section.articleIds && section.articleIds.length > 0 ? section.articleIds : []);

                            let gridStyle = {};
                            if (section.type === 'grid_3') {
                                const count = displaySlots.length;
                                gridStyle = {
                                    display: 'grid',
                                    gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
                                    gap: '0.5rem'
                                };
                            }

                            return (
                                <div 
                                    key={section.id} 
                                    className={`relative group/section border-2 transition-all rounded-lg p-2 ${selectedSectionId === section.id ? 'border-news-red' : 'border-transparent hover:border-blue-200'}`}
                                    style={{ backgroundColor: finalBgColor }}
                                    onClick={() => setSelectedSectionId(section.id)}
                                >
                                    <div className={`absolute -right-10 top-2 flex flex-col gap-1 transition-opacity z-20 ${isSettingsOpen ? 'opacity-100' : 'opacity-0 group-hover/section:opacity-100'}`}>
                                        <button onClick={(e) => {e.stopPropagation(); moveSection(index, 'up')}} disabled={index===0} className="p-2 bg-white border border-gray-200 shadow rounded-full hover:text-news-red disabled:opacity-50 text-black"><ArrowUp size={14}/></button>
                                        <button onClick={(e) => {e.stopPropagation(); moveSection(index, 'down')}} disabled={index===layout.length-1} className="p-2 bg-white border border-gray-200 shadow rounded-full hover:text-news-red disabled:opacity-50 text-black"><ArrowDown size={14}/></button>
                                        <button onClick={(e) => {e.stopPropagation(); removeSection(section.id)}} className="p-2 bg-white border border-gray-200 shadow rounded-full text-red-500 hover:bg-red-50"><Trash2 size={14}/></button>
                                        {section.settings && section.type !== 'carousel' && (
                                            <div className="relative">
                                                <button 
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setActiveSettingsId(isSettingsOpen ? null : section.id);
                                                    }} 
                                                    className={`p-2 shadow rounded-full transition-colors ${isSettingsOpen ? 'bg-news-red text-white' : 'bg-black text-white'}`}
                                                >
                                                    <Settings size={14}/>
                                                </button>
                                                
                                                {isSettingsOpen && (
                                                    <div className="absolute right-full top-0 mr-2 w-72 bg-white p-4 rounded-xl shadow-2xl border border-gray-200 z-50 space-y-3 text-black text-left animate-fade-in" onClick={(e) => e.stopPropagation()}>
                                                        <div className="flex justify-between items-center border-b border-gray-100 pb-2 mb-2">
                                                            <span className="text-[10px] font-bold uppercase text-gray-400">Configuración</span>
                                                            <button onClick={() => setActiveSettingsId(null)} className="text-gray-400 hover:text-black"><X size={14}/></button>
                                                        </div>

                                                        <div className="flex items-start gap-2">
                                                            <input 
                                                                type="checkbox" 
                                                                id={`auto-${section.id}`}
                                                                className="mt-1"
                                                                checked={section.settings.autoFill} 
                                                                onChange={(e) => updateSectionSettings(section.id, { autoFill: e.target.checked })} 
                                                            /> 
                                                            <label htmlFor={`auto-${section.id}`} className="text-xs font-bold text-gray-700 cursor-pointer">
                                                                Relleno Automático <br/>
                                                                <span className="text-[10px] text-gray-400 font-normal normal-case">Muestra últimas noticias si no hay selección manual.</span>
                                                            </label>
                                                        </div>

                                                        {(section.type === 'hero_modern') && (
                                                            <div className="flex items-start gap-2 pt-2 border-t border-gray-100">
                                                                <input 
                                                                    type="checkbox" 
                                                                    id={`invert-${section.id}`}
                                                                    className="mt-1"
                                                                    checked={section.settings.invertLayout || false} 
                                                                    onChange={(e) => updateSectionSettings(section.id, { invertLayout: e.target.checked })} 
                                                                /> 
                                                                <label htmlFor={`invert-${section.id}`} className="text-xs font-bold text-gray-700 cursor-pointer flex items-center gap-1">
                                                                    Invertir Diseño <ArrowRightLeft size={10} /> <br/>
                                                                    <span className="text-[10px] text-gray-400 font-normal normal-case">Imagen derecha, Texto izquierda</span>
                                                                </label>
                                                            </div>
                                                        )}
                                                        
                                                        {section.settings.autoFill && (
                                                            <div className="space-y-2 pt-2 border-t border-gray-100">
                                                                <label className="text-[10px] font-bold uppercase text-gray-400">Filtros de Contenido</label>
                                                                <select 
                                                                    className="w-full text-xs border p-2 rounded" 
                                                                    value={section.settings.categoryFilter || ''} 
                                                                    onChange={(e) => updateSectionSettings(section.id, { categoryFilter: e.target.value, subCategoryFilter: '' })}
                                                                >
                                                                    <option value="">Todas las categorías</option>
                                                                    {navigation.map(n => <option key={n.id} value={n.label}>{n.label}</option>)}
                                                                </select>
                                                                {currentCategory && currentCategory.subItems.length > 0 && (
                                                                    <select 
                                                                        className="w-full text-xs border p-2 rounded" 
                                                                        value={section.settings.subCategoryFilter || ''} 
                                                                        onChange={(e) => updateSectionSettings(section.id, { subCategoryFilter: e.target.value })}
                                                                    >
                                                                        <option value="">Todos los subtemas</option>
                                                                        {currentCategory.subItems.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                                                                    </select>
                                                                )}
                                                            </div>
                                                        )}

                                                        <div className="pt-3 border-t border-gray-100">
                                                            <label className="text-[10px] font-bold uppercase text-gray-400 mb-1 flex items-center gap-1"><Palette size={10} /> Color de Fondo</label>
                                                            <div className="flex items-center gap-3">
                                                                <div className="relative w-8 h-8 rounded-full border border-gray-200 overflow-hidden shrink-0 shadow-sm cursor-pointer group/color">
                                                                    <input 
                                                                        type="color" 
                                                                        value={finalBgColor} 
                                                                        onChange={(e) => updateSectionSettings(section.id, { backgroundColor: e.target.value })}
                                                                        className="absolute inset-0 w-[150%] h-[150%] -top-[25%] -left-[25%] cursor-pointer p-0 border-none outline-none" 
                                                                    />
                                                                </div>
                                                                <div className="flex flex-col">
                                                                    <span className="text-[10px] font-mono text-gray-500 uppercase">{finalBgColor}</span>
                                                                    <span className="text-[9px] text-gray-400">Clic en el círculo para cambiar</span>
                                                                </div>
                                                            </div>
                                                            <div className="flex gap-2 mt-2">
                                                                <button onClick={() => updateSectionSettings(section.id, { backgroundColor: '#FFFFFF' })} className="text-[9px] bg-gray-100 px-2 py-1 rounded hover:bg-gray-200">Reset Blanco</button>
                                                                <button onClick={() => updateSectionSettings(section.id, { backgroundColor: '#000000' })} className="text-[9px] bg-black text-white px-2 py-1 rounded hover:bg-gray-800">Negro</button>
                                                                <button onClick={() => updateSectionSettings(section.id, { backgroundColor: '#FF3D00' })} className="text-[9px] bg-news-red text-white px-2 py-1 rounded hover:bg-red-700">Rojo NEXA</button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {section.type === 'banner' && (
                                        <div className="p-4 text-center">
                                            <input type="text" value={section.title} onChange={(e) => updateSectionTitle(section.id, e.target.value)} className={`bg-transparent text-center w-full text-2xl font-serif font-black uppercase outline-none ${placeholderClass} ${textClass}`} placeholder="TÍTULO AQUÍ" />
                                        </div>
                                    )}

                                    {(section.type === 'grid_3' || section.type === 'list_compact' || section.type === 'carousel') && (
                                        <div className="mb-4 px-2 pt-4">
                                            <input type="text" value={section.title} onChange={(e) => updateSectionTitle(section.id, e.target.value)} className={`bg-transparent w-full text-sm font-black uppercase tracking-widest border-b border-transparent hover:border-gray-300 focus:border-black outline-none py-1 ${textClass} ${placeholderClass}`} placeholder="TÍTULO DE SECCIÓN (OPCIONAL)..." />
                                        </div>
                                    )}

                                    {section.type === 'hero_classic' && (
                                        <div className="w-full aspect-video">
                                            {renderArticleSlot(section, 0, 'w-full h-full')}
                                        </div>
                                    )}

                                    {section.type === 'hero_modern' && (
                                        <div className="grid grid-cols-2 gap-4 h-64">
                                            <div className={`h-full col-span-1 ${invert ? 'order-2' : 'order-1'}`}>
                                                {renderArticleSlot(section, 0, 'w-full h-full')}
                                            </div>
                                            <div className={`flex flex-col justify-center p-4 bg-gray-50 border border-dashed border-gray-200 text-black col-span-1 ${invert ? 'order-1' : 'order-2'}`}>
                                                <div className="h-4 w-20 bg-gray-200 mb-4 rounded"></div>
                                                <div className="h-8 w-full bg-gray-200 mb-2 rounded"></div>
                                                <div className="h-8 w-3/4 bg-gray-200 mb-4 rounded"></div>
                                                <div className="h-20 w-full bg-gray-200 rounded"></div>
                                            </div>
                                        </div>
                                    )}

                                    {section.type === 'grid_3' && (
                                        <div className={`relative p-2 border border-dashed rounded ${textColor === 'white' ? 'border-white/20' : 'border-gray-200'}`}>
                                            {displaySlots.length > 0 ? (
                                                <div style={gridStyle} className="relative">
                                                    {displaySlots.map((_, i) => (
                                                        <div key={i} className="aspect-[4/3] relative group/slot">
                                                            {renderArticleSlot(section, i, 'w-full h-full')}
                                                            <button 
                                                                onClick={(e) => { e.stopPropagation(); removeSlot(section.id, i); }}
                                                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover/slot:opacity-100 transition-opacity z-30 shadow-sm"
                                                                title="Eliminar caja"
                                                            >
                                                                <X size={12} />
                                                            </button>
                                                        </div>
                                                    ))}
                                                    {displaySlots.length < 4 && (
                                                        <button 
                                                            onClick={(e) => {e.stopPropagation(); addSlot(section.id);}}
                                                            className={`aspect-[4/3] border-2 border-dashed rounded flex flex-col items-center justify-center transition-colors gap-2 ${textColor === 'white' ? 'border-white/30 text-white/50 hover:text-white hover:border-white hover:bg-white/10' : 'border-gray-300 text-gray-400 hover:text-news-red hover:bg-red-50 hover:border-red-200'}`}
                                                        >
                                                            <PlusCircle size={24} />
                                                            <span className="text-[9px] font-bold uppercase">Añadir</span>
                                                        </button>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="flex justify-center py-6">
                                                     <button 
                                                        onClick={(e) => {e.stopPropagation(); addSlot(section.id);}}
                                                        className={`flex items-center gap-2 px-6 py-3 rounded-full transition-colors text-xs font-bold uppercase tracking-widest shadow-lg ${textColor === 'white' ? 'bg-white text-black hover:bg-gray-200' : 'bg-black text-white hover:bg-news-red'}`}
                                                    >
                                                        <PlusCircle size={16} /> Añadir Primera Noticia (Fila)
                                                    </button>
                                                </div>
                                            )}
                                            
                                            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 z-20 opacity-0 group-hover/section:opacity-100 transition-opacity">
                                                <button 
                                                    onClick={(e) => {e.stopPropagation(); insertSection(index);}}
                                                    className="bg-black text-white text-[9px] font-bold uppercase px-3 py-1 rounded-full shadow-lg flex items-center gap-1 hover:bg-news-red transition-colors border border-white"
                                                >
                                                    <ArrowDown size={10} /> Añadir Fila Debajo
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {section.type === 'list_compact' && (
                                        <div className="flex flex-col gap-2">
                                            {displaySlots.map((_, i) => {
                                                const isRowInverted = section.settings?.invertedSlots?.includes(i);
                                                return (
                                                    <div key={i} className={`h-20 flex gap-4 border p-2 border-dashed border-gray-200 bg-white/50 relative group/slot ${isRowInverted ? 'flex-row-reverse text-right' : ''}`}>
                                                        <div className="w-24 h-full shrink-0">
                                                            {renderArticleSlot(section, i, 'w-full h-full')}
                                                        </div>
                                                        <div className={`flex-grow flex flex-col justify-center space-y-2 ${isRowInverted ? 'items-end' : 'items-start'}`}>
                                                            <div className="h-3 w-3/4 bg-gray-200 rounded"></div>
                                                            <div className="h-2 w-1/2 bg-gray-200 rounded"></div>
                                                        </div>
                                                        
                                                        <div className="absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover/slot:opacity-100 transition-opacity z-30">
                                                            <button 
                                                                onClick={(e) => { e.stopPropagation(); toggleSlotInvert(section.id, i); }}
                                                                className={`rounded-full p-1 shadow-sm text-xs ${isRowInverted ? 'bg-news-blue text-white' : 'bg-white text-gray-500 border border-gray-200 hover:text-news-blue'}`}
                                                                title="Invertir fila"
                                                            >
                                                                <ArrowRightLeft size={12} />
                                                            </button>
                                                            <button 
                                                                onClick={(e) => { e.stopPropagation(); removeSlot(section.id, i); }}
                                                                className="bg-red-500 text-white rounded-full p-1 shadow-sm"
                                                                title="Eliminar fila"
                                                            >
                                                                <X size={12} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                            <button 
                                                onClick={(e) => {e.stopPropagation(); addSlot(section.id);}}
                                                className={`w-full h-12 border-2 border-dashed rounded flex items-center justify-center gap-2 transition-colors ${textColor === 'white' ? 'border-white/30 text-white/50 hover:text-white hover:border-white hover:bg-white/10' : 'border-gray-300 text-gray-400 hover:text-news-red hover:bg-red-50 hover:border-red-200'}`}
                                            >
                                                <PlusCircle size={16} />
                                                <span className="text-[10px] font-bold uppercase">Añadir Fila a Lista</span>
                                            </button>
                                        </div>
                                    )}

                                    {section.type === 'carousel' && (
                                        <div className="flex gap-4 overflow-x-auto pb-4 opacity-100 items-start">
                                            {displaySlots.map((_, i) => (
                                                <div key={i} className="min-w-[200px] w-[200px] aspect-video relative group/slot">
                                                    {renderArticleSlot(section, i, 'w-full h-full')}
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); removeSlot(section.id, i); }}
                                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover/slot:opacity-100 transition-opacity z-30 shadow-sm"
                                                        title="Eliminar diapositiva"
                                                    >
                                                        <X size={12} />
                                                    </button>
                                                    <div className={`text-center mt-1 text-[9px] font-bold uppercase ${textColor === 'white' ? 'text-white/50' : 'text-gray-400'}`}>Slide {i+1}</div>
                                                </div>
                                            ))}
                                            
                                            <button 
                                                onClick={(e) => {e.stopPropagation(); addSlot(section.id);}}
                                                className={`min-w-[100px] aspect-video border-2 border-dashed rounded flex flex-col items-center justify-center transition-colors gap-2 ${textColor === 'white' ? 'border-white/30 text-white/50 hover:text-white hover:border-white hover:bg-white/10' : 'border-gray-300 text-gray-400 hover:text-news-red hover:bg-red-50 hover:border-red-200'}`}
                                            >
                                                <PlusCircle size={24} />
                                                <span className="text-[9px] font-bold uppercase">Añadir</span>
                                            </button>
                                        </div>
                                    )}

                                </div>
                            );
                        })}

                        {layout.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-20 text-gray-300 border-2 border-dashed border-gray-200 rounded-lg">
                                <Layout size={48} className="mb-4" />
                                <p className="font-bold uppercase tracking-widest text-sm">El lienzo está vacío</p>
                                <p className="text-xs">Añade secciones desde el panel izquierdo</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>

        {articleSelector && (
            <div className="fixed inset-0 z-[300] bg-black/50 flex items-center justify-center p-8 backdrop-blur-sm animate-fade-in">
                <div className="bg-white w-full max-w-2xl rounded-xl shadow-2xl flex flex-col max-h-[80vh]">
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                        <h3 className="font-bold uppercase tracking-widest text-sm">Seleccionar Noticia</h3>
                        <button onClick={() => setArticleSelector(null)}><X size={20}/></button>
                    </div>
                    
                    <div className="p-4 border-b border-gray-100 flex flex-col gap-3">
                        <div className="relative">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                            <input 
                                type="text" 
                                autoFocus
                                placeholder="Buscar por titular..." 
                                value={articleSearch}
                                onChange={e => setArticleSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:border-black"
                            />
                        </div>
                        <div className="flex gap-2">
                            <select 
                                value={filterCategory}
                                onChange={e => { setFilterCategory(e.target.value); setFilterSubCategory(''); }}
                                className="bg-white border border-gray-200 text-xs font-bold uppercase rounded-lg p-2.5 outline-none focus:border-black flex-grow hover:bg-gray-50 cursor-pointer"
                            >
                                <option value="">Todas las Categorías</option>
                                {navigation.map(n => <option key={n.id} value={n.label}>{n.label}</option>)}
                            </select>

                            {currentCategoryObj && currentCategoryObj.subItems.length > 0 && (
                                <select
                                    value={filterSubCategory}
                                    onChange={e => setFilterSubCategory(e.target.value)}
                                    className="bg-white border border-gray-200 text-xs font-bold uppercase rounded-lg p-2.5 outline-none focus:border-black flex-grow hover:bg-gray-50 cursor-pointer"
                                >
                                    <option value="">Todos los Subtemas</option>
                                    {currentCategoryObj.subItems.map(s => (
                                         <option key={s} value={s}>{s.replace('page:', 'Página: ')}</option>
                                    ))}
                                </select>
                            )}

                            <button 
                                onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
                                className="bg-white border border-gray-200 p-2.5 rounded-lg hover:bg-gray-50 hover:border-black transition-all flex items-center gap-2 min-w-fit"
                                title={sortOrder === 'desc' ? "Orden: Más recientes primero" : "Orden: Más antiguos primero"}
                            >
                                <span className="text-[10px] font-bold uppercase hidden sm:inline">{sortOrder === 'desc' ? 'Recientes' : 'Antiguos'}</span>
                                {sortOrder === 'desc' ? <ArrowDown size={16} /> : <ArrowUp size={16} />}
                            </button>
                        </div>
                    </div>

                    <div className="flex-grow overflow-y-auto p-2">
                        {getFilteredArticles().length === 0 ? (
                            <div className="text-center py-12 text-gray-400">
                                <Search size={32} className="mx-auto mb-2 opacity-20" />
                                <p className="text-xs font-bold uppercase">No se encontraron noticias</p>
                            </div>
                        ) : (
                            getFilteredArticles().map(article => (
                                <div 
                                    key={article.id} 
                                    onClick={() => selectArticle(article)}
                                    className="flex items-center gap-4 p-3 hover:bg-gray-50 cursor-pointer rounded-lg group transition-colors border border-transparent hover:border-gray-100"
                                >
                                    <div className="w-16 h-12 bg-gray-200 rounded overflow-hidden shrink-0">
                                        {article.imageUrl ? (
                                            <img src={article.imageUrl} className="w-full h-full object-cover" alt="" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-400"><ImageIcon size={16}/></div>
                                        )}
                                    </div>
                                    <div className="flex-grow min-w-0">
                                        <h4 className="text-sm font-bold leading-tight group-hover:text-news-red transition-colors truncate" dangerouslySetInnerHTML={{__html: article.headline}}></h4>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-[10px] font-bold uppercase bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{article.category}</span>
                                            {article.subCategory && <span className="text-[10px] font-bold uppercase text-gray-400 px-1.5 py-0.5 border border-gray-200 rounded">{article.subCategory}</span>}
                                            <span className="text-[10px] text-gray-400 uppercase ml-auto">{new Date(article.timestamp).toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        )}

    </div>
  );
};

export default AdminHomepageBuilder;
