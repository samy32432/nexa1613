
import React, { useRef, useState, useEffect } from 'react';
import { Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, Type, Highlighter, X, ChevronDown, ChevronUp, PenTool } from 'lucide-react';

const EditorToolbar: React.FC = () => {
  const [isMinimized, setIsMinimized] = useState(true);
  const savedRange = useRef<Range | null>(null);
  
  // State to track active formatting commands
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    justifyLeft: false,
    justifyCenter: false,
    justifyRight: false
  });

  const updateActiveStates = () => {
      try {
        setActiveFormats({
            bold: document.queryCommandState('bold'),
            italic: document.queryCommandState('italic'),
            underline: document.queryCommandState('underline'),
            justifyLeft: document.queryCommandState('justifyLeft'),
            justifyCenter: document.queryCommandState('justifyCenter'),
            justifyRight: document.queryCommandState('justifyRight'),
        });
      } catch (e) {
          // Ignore errors if document is not ready or no selection
      }
  };
  
  // --- SELECTION MANAGEMENT ---
  // Automatically track selection changes to handle switching between multiple editable fields
  useEffect(() => {
    const handleSelectionChange = () => {
        const selection = window.getSelection();
        
        let isEditable = false;
        if (selection && selection.rangeCount > 0) {
            let node = selection.anchorNode;
            while(node && node !== document.body) {
                if (node instanceof HTMLElement && node.isContentEditable) {
                    isEditable = true;
                    break;
                }
                node = node.parentNode;
            }
        }

        if (isEditable) {
            // Only update if selection is inside an editable element
            updateActiveStates();
            if (selection && selection.rangeCount > 0) {
                savedRange.current = selection.getRangeAt(0).cloneRange();
            }
        } else {
            // Reset active states if focus is lost or not in editable area
            setActiveFormats({
                bold: false,
                italic: false,
                underline: false,
                justifyLeft: false,
                justifyCenter: false,
                justifyRight: false
            });
        }
    };

    document.addEventListener('selectionchange', handleSelectionChange);
    return () => {
        document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, []);

  const saveSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      savedRange.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    const selection = window.getSelection();
    if (savedRange.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRange.current);
    }
  };

  // --- COMMAND EXECUTION ---
  const execCmd = (command: string, value: string | undefined = undefined) => {
      restoreSelection();
      document.execCommand(command, false, value);
      saveSelection();
      updateActiveStates(); // Update states immediately after command
      
      // Dispatch input event to notify React components (contentEditable) that content changed
      // This is critical for state synchronization when using toolbar buttons
      const selection = window.getSelection();
      if (selection && selection.anchorNode) {
          let node = selection.anchorNode;
          // Traverse up to find the contentEditable container
          while (node && node !== document.body) {
              if (node instanceof HTMLElement && node.isContentEditable) {
                  node.dispatchEvent(new Event('input', { bubbles: true }));
                  break;
              }
              node = node.parentNode;
          }
      }
  };

  // Helper para botones de toolbar
  const ToolbarBtn = ({ onClick, children, title, active = false }: any) => (
    <button 
      type="button" 
      onMouseDown={(e) => {
          e.preventDefault(); 
          onClick(e);
      }}
      className={`p-1.5 rounded transition-colors border border-transparent ${active ? 'bg-black text-white border-black shadow-sm' : 'hover:bg-gray-200 text-gray-700'}`} 
      title={title}
    >
      {children}
    </button>
  );

  return (
    <div className="sticky top-0 z-50 w-full bg-white border-b border-gray-200 shadow-sm transition-all duration-300">
        
        {/* Toggle Bar */}
        <div 
            className="bg-gray-50 hover:bg-gray-100 cursor-pointer border-b border-gray-200 p-1 flex items-center justify-center gap-2"
            onClick={() => setIsMinimized(!isMinimized)}
        >
            {isMinimized ? (
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gray-500">
                    <PenTool size={12} /> Mostrar Herramientas de Edición <ChevronDown size={12} />
                </div>
            ) : (
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gray-500">
                    <ChevronUp size={12} /> Ocultar Herramientas
                </div>
            )}
        </div>

        {/* Toolbar Content */}
        {!isMinimized && (
            <div className="flex items-center p-2 gap-2 flex-wrap animate-fade-in">
                {/* Typography Family */}
                <div className="relative group">
                    <select 
                        onChange={(e) => execCmd('fontName', e.target.value)}
                        onMouseDown={(e) => e.stopPropagation()} 
                        className="border border-gray-200 rounded text-xs px-2 py-1 outline-none focus:border-black cursor-pointer bg-white h-8 w-32"
                        title="Fuente"
                    >
                        <option value="Rajdhani">NEXA</option>
                        <option value="Exo 2">Exo 2</option>
                        <option value="Arial">Arial</option>
                        <option value="Georgia">Georgia</option>
                        <option value="Times New Roman">Times</option>
                        <option value="Impact">Impact</option>
                        <option value="Oswald">Oswald</option>
                        <option value="Verdana">Verdana</option>
                        <option value="Comic Sans MS">Comic</option>
                        <option value="Courier New">Courier</option>
                        <option value="Helvetica">Helvetica</option>
                        <option value="Palatino">Palatino</option>
                        <option value="Garamond">Garamond</option>
                        <option value="Bookman">Bookman</option>
                        <option value="Trebuchet MS">Trebuchet</option>
                        <option value="Arial Black">Arial Black</option>
                    </select>
                </div>

                {/* Font Size */}
                <select 
                    onChange={(e) => execCmd('fontSize', e.target.value)}
                    onMouseDown={(e) => e.stopPropagation()}
                    className="border border-gray-200 rounded text-xs px-2 py-1 outline-none focus:border-black cursor-pointer bg-white h-8 w-16"
                    title="Tamaño"
                >
                    <option value="3">N</option>
                    <option value="1">XS</option>
                    <option value="2">S</option>
                    <option value="4">L</option>
                    <option value="5">XL</option>
                    <option value="6">2XL</option>
                    <option value="7">MAX</option>
                </select>

                <div className="w-px h-6 bg-gray-300 mx-1"></div>

                {/* Text Style */}
                <div className="flex bg-gray-50 border border-gray-200 rounded p-0.5 gap-0.5">
                    <ToolbarBtn onClick={() => execCmd('bold')} title="Negrita" active={activeFormats.bold}><Bold size={16}/></ToolbarBtn>
                    <ToolbarBtn onClick={() => execCmd('italic')} title="Cursiva" active={activeFormats.italic}><Italic size={16}/></ToolbarBtn>
                    <ToolbarBtn onClick={() => execCmd('underline')} title="Subrayado" active={activeFormats.underline}><Underline size={16}/></ToolbarBtn>
                </div>

                {/* Colors */}
                <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded p-0.5 px-2">
                    <div className="relative group cursor-pointer" title="Color de Texto">
                            <Type size={16} className="text-black mb-[2px]"/>
                            <div className="h-0.5 w-full bg-black group-hover:bg-news-red"></div>
                            <input 
                            type="color" 
                            onChange={(e) => {
                                restoreSelection();
                                execCmd('foreColor', e.target.value);
                            }}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" 
                        />
                    </div>
                </div>

                <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded p-0.5 px-2">
                    <div className="relative group cursor-pointer" title="Resaltado (Fondo)">
                            <Highlighter size={16} className="text-black mb-[2px]"/>
                            <div className="h-0.5 w-full bg-yellow-400"></div>
                            <input 
                            type="color" 
                            onChange={(e) => {
                                restoreSelection();
                                execCmd('hiliteColor', e.target.value);
                            }}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" 
                        />
                    </div>
                    <button 
                        type="button"
                        onMouseDown={(e) => {
                            e.preventDefault();
                            execCmd('hiliteColor', 'transparent');
                        }}
                        className="p-1 hover:bg-gray-200 rounded text-gray-400 hover:text-red-500 transition-colors"
                        title="Quitar Resaltado"
                    >
                        <X size={12} />
                    </button>
                </div>

                <div className="w-px h-6 bg-gray-300 mx-1"></div>

                {/* Alignment */}
                <div className="flex bg-gray-50 border border-gray-200 rounded p-0.5 gap-0.5">
                    <ToolbarBtn onClick={() => execCmd('justifyLeft')} title="Izquierda" active={activeFormats.justifyLeft}><AlignLeft size={16}/></ToolbarBtn>
                    <ToolbarBtn onClick={() => execCmd('justifyCenter')} title="Centro" active={activeFormats.justifyCenter}><AlignCenter size={16}/></ToolbarBtn>
                    <ToolbarBtn onClick={() => execCmd('justifyRight')} title="Derecha" active={activeFormats.justifyRight}><AlignRight size={16}/></ToolbarBtn>
                </div>
            </div>
        )}
    </div>
  );
};

export default EditorToolbar;
