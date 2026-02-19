import React, { useState, useEffect, useRef } from 'react';
import { NewsArticle, NavItem } from '../types';
import { Send, Image as ImageIcon, Video, Mic, Upload, Trash2, Clock, ArrowLeft, Crop, RotateCw, AlignCenter, AlignLeft, AlignRight, Layout, Star, PlayCircle, AlertTriangle, Camera, RefreshCw, X, Maximize2, Minimize2, Palette, PanelTop, Megaphone, Monitor, ArrowDownToLine, FileText, Smartphone, Tag, PanelRight, Link2, Search, Newspaper } from 'lucide-react';
import EditorToolbar from './EditorToolbar';
import { dbService } from '../services/dbService';

interface AdminPublisherProps {
  onClose: () => void;
  onPublish: (article: Omit<NewsArticle, 'id' | 'timestamp'>) => void;
  initialData?: NewsArticle | null;
  navigationConfig: NavItem[];
}

const getContrastColor = (hexColor: string) => {
    if (!hexColor || !hexColor.startsWith('#')) return 'black';
    const r = parseInt(hexColor.substr(1, 2), 16);
    const g = parseInt(hexColor.substr(3, 2), 16);
    const b = parseInt(hexColor.substr(5, 2), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? 'black' : 'white';
};

const AdminPublisher: React.FC<AdminPublisherProps> = ({ onClose, onPublish, initialData, navigationConfig }) => {
  const [category, setCategory] = useState<string>(navigationConfig[0]?.label || 'General');
  const [subCategory, setSubCategory] = useState('');
  
  // Cover State
  const [showCover, setShowCover] = useState(true);
  const [coverImage, setCoverImage] = useState('');
  const [coverVideo, setCoverVideo] = useState(''); 
  
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  
  const [contentWidth, setContentWidth] = useState<'normal' | 'wide'>('normal');
  const [layoutMode, setLayoutMode] = useState<'card' | 'flat'>('card');
  const [layoutAlignment, setLayoutAlignment] = useState<'center' | 'left'>('center'); // NEW: Center vs Left
  const [backgroundColor, setBackgroundColor] = useState('#FFFFFF');

  // Promotion State
  const [promotionEnabled, setPromotionEnabled] = useState(false);
  const [promotionType, setPromotionType] = useState<'popup' | 'footer'>('popup');
  const [promotionLabel, setPromotionLabel] = useState('Te puede interesar');

  // Badge State
  const [badgeText, setBadgeText] = useState('');
  const [badgeColor, setBadgeColor] = useState<'red' | 'blue' | 'black' | 'gold' | 'green'>('red');

  // Related Article State
  const [availableArticles, setAvailableArticles] = useState<NewsArticle[]>([]);
  const [relatedSearch, setRelatedSearch] = useState('');

  // Tool State Management
  const [activePopup, setActivePopup] = useState<string | null>(null);
  const [popupTop, setPopupTop] = useState(0);

  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [isCapturingFrame, setIsCapturingFrame] = useState(false);
  const [toolbarPos, setToolbarPos] = useState({ top: 0, left: 0, visible: false });

  const headlineRef = useRef<HTMLHeadingElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const coverVideoInputRef = useRef<HTMLInputElement>(null);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);

  const currentNav = navigationConfig.find(n => n.label === category);
  const currentSubItems = currentNav?.subItems || [];

  useEffect(() => {
    const styleId = 'nexa-editor-styles';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.innerHTML = `
            .nexa-media-wrapper { position: relative; cursor: grab; user-select: none; display: inline-block; vertical-align: top; margin: 0.5rem; min-width: 20px; min-height: 20px; transform-origin: center center; box-sizing: border-box; height: auto; overflow: hidden; }
            .nexa-media-wrapper:active { cursor: grabbing; }
            img.nexa-media-content { pointer-events: none; }
            
            /* Overlay de edición para arrastre fácil */
            .nexa-editor-overlay { position: absolute; top: 0; left: 0; width: 100%; height: 100%; z-index: 20; background: rgba(0,0,0,0); cursor: grab; }
            .nexa-editor-overlay:active { cursor: grabbing; }

            .nexa-media-content { width: 100%; height: 100%; display: block; object-fit: fill; transform-origin: top left; }
            .nexa-media-selected { outline: 2px solid #3b82f6; z-index: 50; overflow: visible !important; }
            .nexa-media-cropping { outline: 2px dashed #000; overflow: hidden !important; cursor: crosshair !important; }
            .nexa-media-cropping .nexa-media-content { position: absolute; object-fit: fill; max-width: none; max-height: none; }
            .nexa-handle { position: absolute; width: 10px; height: 10px; background: white; border: 1px solid #3b82f6; z-index: 60; display: none; }
            .nexa-media-selected .nexa-handle { display: block; }
            
            /* Hide handles for audio and related cards (fixed width components) */
            .nexa-media-audio-selected .handle-n, .nexa-media-audio-selected .handle-s, .nexa-media-audio-selected .handle-ne, .nexa-media-audio-selected .handle-nw, .nexa-media-audio-selected .handle-se, .nexa-media-audio-selected .handle-sw { display: none !important; }
            .nexa-media-audio-selected .handle-e, .nexa-media-audio-selected .handle-w { height: 20px !important; top: 50% !important; transform: translateY(-50%) !important; border-radius: 2px; background: #3b82f6; }
            .nexa-media-fixed-selected .nexa-handle { display: none !important; }
            .nexa-media-fixed-selected .nexa-rotator { display: none !important; }

            .handle-nw { top: -5px; left: -5px; cursor: nw-resize; }
            .handle-n { top: -5px; left: 50%; transform: translateX(-50%); cursor: n-resize; }
            .handle-ne { top: -5px; right: -5px; cursor: ne-resize; }
            .handle-e { top: 50%; right: -5px; transform: translateY(-50%); cursor: e-resize; }
            .handle-se { bottom: -5px; right: -5px; cursor: se-resize; }
            .handle-s { bottom: -5px; left: 50%; transform: translateX(-50%); cursor: s-resize; }
            .handle-sw { bottom: -5px; left: -5px; cursor: sw-resize; }
            .handle-w { top: 50%; left: -5px; transform: translateY(-50%); cursor: w-resize; }
            .nexa-rotator { position: absolute; top: -30px; left: 50%; transform: translateX(-50%); width: 24px; height: 24px; background: white; border: 1px solid #3b82f6; border-radius: 50%; cursor: grab; z-index: 60; display: none; background-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>'); background-repeat: no-repeat; background-position: center; }
            .nexa-media-selected .nexa-rotator { display: block; }
            .nexa-media-audio-selected .nexa-rotator { display: none !important; }
            [contenteditable]:empty:before { content: attr(data-placeholder); color: #9ca3af; cursor: text; }
            .float-left { float: left; margin-right: 1rem; margin-bottom: 0.5rem; }
            .float-right { float: right; margin-left: 1rem; margin-bottom: 0.5rem; }
            .float-none { display: block; margin: 1rem auto; clear: both; }
            .nexa-sidebar-scroll { overflow-y: auto; scrollbar-width: none; -ms-overflow-style: none; }
            .nexa-sidebar-scroll::-webkit-scrollbar { width: 0; height: 0; }
        `;
        document.head.appendChild(style);
    }
  }, []);

  useEffect(() => {
    // Load articles for linking tool
    dbService.getArticles().then(setAvailableArticles);

    if (initialData) {
      if (headlineRef.current) headlineRef.current.innerHTML = initialData.headline;
      if (contentRef.current) contentRef.current.innerHTML = initialData.content;
      setCoverImage(initialData.imageUrl || '');
      setCoverVideo(initialData.videoUrl || '');
      setShowCover(true); 
      
      setCategory(initialData.category);
      setSubCategory(initialData.subCategory || '');
      setContentWidth(initialData.contentWidth || 'normal');
      setLayoutMode(initialData.layoutMode || 'card'); 
      setLayoutAlignment(initialData.layoutAlignment || 'center');
      setBackgroundColor(initialData.backgroundColor || '#FFFFFF');
      if (initialData.scheduledFor) {
        const d = new Date(initialData.scheduledFor);
        setScheduleDate(d.toISOString().split('T')[0]);
        setScheduleTime(d.toTimeString().slice(0, 5));
      }
      
      if (initialData.promotion) {
          setPromotionEnabled(initialData.promotion.enabled);
          setPromotionType(initialData.promotion.type);
          setPromotionLabel(initialData.promotion.label || 'Te puede interesar');
      }

      if (initialData.badge) {
          setBadgeText(initialData.badge.text);
          setBadgeColor(initialData.badge.color);
      }
    }
  }, [initialData]);

  // Close popups on sidebar scroll
  const handleSidebarScroll = () => {
      if (activePopup) setActivePopup(null);
  };

  const togglePopup = (e: React.MouseEvent, popupName: string) => {
      e.preventDefault();
      e.stopPropagation();
      if (activePopup === popupName) {
          setActivePopup(null);
      } else {
          // Calculate vertical position relative to viewport
          const rect = e.currentTarget.getBoundingClientRect();
          setPopupTop(rect.top);
          setActivePopup(popupName);
      }
  };

  const updateToolbarPosition = () => {
      if (!selectedMediaId) { setToolbarPos(prev => ({...prev, visible: false})); return; }
      const el = document.getElementById(selectedMediaId);
      const container = scrollContainerRef.current;
      if (!el || !container) return;
      const elRect = el.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      const top = (elRect.bottom - containerRect.top) + container.scrollTop + 10;
      const left = (elRect.left - containerRect.left) + (elRect.width / 2);
      setToolbarPos({ top, left, visible: true });
  };

  useEffect(() => {
      updateToolbarPosition();
      const container = scrollContainerRef.current;
      if (container) { container.addEventListener('scroll', updateToolbarPosition); }
      window.addEventListener('resize', updateToolbarPosition);
      return () => { if (container) { container.removeEventListener('scroll', updateToolbarPosition); } window.removeEventListener('resize', updateToolbarPosition); };
  }, [selectedMediaId]);

  const updateMediaStyle = (prop: string, value: any) => {
      if (!selectedMediaId) return;
      const el = document.getElementById(selectedMediaId);
      if (!el) return;
      if (prop === 'float') { el.className = `nexa-media-wrapper nexa-media-selected ${value === 'left' ? 'float-left' : value === 'right' ? 'float-right' : 'float-none'}`; updateToolbarPosition(); }
      else if (prop === 'rotation') { el.style.transform = `rotate(${value}deg)`; }
      if (contentRef.current) { const event = new Event('input', { bubbles: true }); contentRef.current.dispatchEvent(event); }
  };

  const deleteSelectedMedia = () => { if (!selectedMediaId) return; const el = document.getElementById(selectedMediaId); if (el) el.remove(); setSelectedMediaId(null); };

  const toggleCropMode = () => {
      if (!selectedMediaId) return;
      const el = document.getElementById(selectedMediaId);
      if (!el) return;
      const img = el.querySelector('img');
      if (!img) return;
      if (isCropping) { el.classList.remove('nexa-media-cropping'); setIsCropping(false); }
      else { el.classList.add('nexa-media-cropping'); const wrapperRect = el.getBoundingClientRect(); el.style.width = `${wrapperRect.width}px`; el.style.height = `${wrapperRect.height}px`; const currentTop = parseFloat(img.style.top || '0'); const currentLeft = parseFloat(img.style.left || '0'); const currentWidth = parseFloat(img.style.width) || wrapperRect.width; const currentHeight = parseFloat(img.style.height) || wrapperRect.height; img.style.width = `${currentWidth}px`; img.style.height = `${currentHeight}px`; img.style.top = `${currentTop}px`; img.style.left = `${currentLeft}px`; setIsCropping(true); }
  };

  const resizeRef = useRef<{ el: HTMLElement; img: HTMLElement | null; startX: number; startY: number; startWidth: number; startHeight: number; startImgLeft: number; startImgTop: number; direction: string; aspectRatio: number; } | null>(null);
  const rotationRef = useRef<{ el: HTMLElement; center: { x: number, y: number }; } | null>(null);

  useEffect(() => {
      const editor = contentRef.current;
      if (!editor) return;
      const deselectAll = () => { const selected = editor.querySelectorAll('.nexa-media-selected'); selected.forEach(el => { el.classList.remove('nexa-media-selected'); el.classList.remove('nexa-media-audio-selected'); el.classList.remove('nexa-media-fixed-selected'); }); editor.querySelectorAll('.nexa-handle').forEach(el => el.remove()); editor.querySelectorAll('.nexa-rotator').forEach(el => el.remove()); setSelectedMediaId(null); setIsCropping(false); };
      
      const selectElement = (el: HTMLElement) => { 
          deselectAll(); 
          el.classList.add('nexa-media-selected'); 
          
          if (el.querySelector('audio')) { 
              el.classList.add('nexa-media-audio-selected'); 
          }
          if (el.querySelector('.nexa-related-card')) {
              el.classList.add('nexa-media-fixed-selected'); // Fixed size, no handles
          }

          setSelectedMediaId(el.id); 
          
          const directions = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']; 
          directions.forEach(dir => { const handle = document.createElement('div'); handle.className = `nexa-handle handle-${dir}`; handle.dataset.dir = dir; el.appendChild(handle); }); 
          const rotator = document.createElement('div'); rotator.className = 'nexa-rotator'; el.appendChild(rotator); 
      };

      const handleMouseDown = (e: MouseEvent) => { const target = e.target as HTMLElement; if (target.classList.contains('nexa-handle')) { e.preventDefault(); e.stopPropagation(); const wrapper = target.closest('.nexa-media-wrapper') as HTMLElement; if (wrapper) { const img = wrapper.querySelector('img') as HTMLElement; resizeRef.current = { el: wrapper, img: img, startX: e.clientX, startY: e.clientY, startWidth: wrapper.offsetWidth, startHeight: wrapper.offsetHeight, startImgLeft: img ? parseFloat(img.style.left || '0') : 0, startImgTop: img ? parseFloat(img.style.top || '0') : 0, direction: target.dataset.dir || 'se', aspectRatio: wrapper.offsetWidth / wrapper.offsetHeight }; } return; } if (target.classList.contains('nexa-rotator')) { e.preventDefault(); e.stopPropagation(); const wrapper = target.closest('.nexa-media-wrapper') as HTMLElement; if (wrapper) { const rect = wrapper.getBoundingClientRect(); rotationRef.current = { el: wrapper, center: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } }; } return; } const wrapper = target.closest('.nexa-media-wrapper') as HTMLElement; if (wrapper) { if (selectedMediaId !== wrapper.id) { selectElement(wrapper); } } else { if (!target.closest('.media-toolbar-popup')) { deselectAll(); } } };
      const handleDoubleClick = (e: MouseEvent) => { const target = e.target as HTMLElement; const wrapper = target.closest('.nexa-media-wrapper') as HTMLElement; if (wrapper) { if (!wrapper.querySelector('img')) return; e.preventDefault(); toggleCropMode(); } };
      const handleMouseMove = (e: MouseEvent) => { if (resizeRef.current) { e.preventDefault(); const { el, img, startX, startY, startWidth, startHeight, startImgLeft, startImgTop, direction, aspectRatio } = resizeRef.current; const dx = e.clientX - startX; const dy = e.clientY - startY; const isAudio = !!el.querySelector('audio'); if (isAudio) { if (direction.includes('e')) { el.style.width = `${Math.max(150, startWidth + dx)}px`; } if (direction.includes('w')) { el.style.width = `${Math.max(150, startWidth - dx)}px`; } el.style.height = '54px'; } else if (isCropping && img) { if (direction.includes('e')) { el.style.width = `${Math.max(20, startWidth + dx)}px`; } if (direction.includes('s')) { el.style.height = `${Math.max(20, startHeight + dy)}px`; } if (direction.includes('w')) { const newWidth = Math.max(20, startWidth - dx); el.style.width = `${newWidth}px`; if (newWidth !== startWidth) { img.style.left = `${startImgLeft + dx}px`; } } if (direction.includes('n')) { const newHeight = Math.max(20, startHeight - dy); el.style.height = `${newHeight}px`; if (newHeight !== startHeight) { img.style.top = `${startImgTop + dy}px`; } } } else { if (img) { img.style.width = '100%'; img.style.height = '100%'; img.style.top = '0'; img.style.left = '0'; } const isCorner = ['ne', 'nw', 'se', 'sw'].includes(direction); if (isCorner) { let newWidth = Math.max(50, direction.includes('e') ? startWidth + dx : startWidth - dx); const newHeight = newWidth / aspectRatio; el.style.width = `${newWidth}px`; el.style.height = `${newHeight}px`; } else { if (direction.includes('e')) el.style.width = `${Math.max(50, startWidth + dx)}px`; if (direction.includes('w')) el.style.width = `${Math.max(50, startWidth - dx)}px`; if (direction.includes('s')) el.style.height = `${Math.max(50, startHeight + dy)}px`; if (direction.includes('n')) el.style.height = `${Math.max(50, startHeight - dy)}px`; } } updateToolbarPosition(); } if (rotationRef.current) { e.preventDefault(); const { el, center } = rotationRef.current; const angle = Math.atan2(e.clientY - center.y, e.clientX - center.x); let degree = angle * (180 / Math.PI) + 90; el.style.transform = `rotate(${degree}deg)`; } };
      const handleMouseUp = () => { resizeRef.current = null; rotationRef.current = null; };
      const handleDragStart = (e: DragEvent) => { const target = e.target as HTMLElement; const wrapper = target.closest('.nexa-media-wrapper'); if (wrapper) { e.dataTransfer?.setData('text/plain', wrapper.id); e.dataTransfer!.effectAllowed = 'move'; } };
      editor.addEventListener('mousedown', handleMouseDown); editor.addEventListener('dblclick', handleDoubleClick); editor.addEventListener('dragstart', handleDragStart); window.addEventListener('mousemove', handleMouseMove); window.addEventListener('mouseup', handleMouseUp);
      return () => { editor.removeEventListener('mousedown', handleMouseDown); editor.removeEventListener('dblclick', handleDoubleClick); editor.removeEventListener('dragstart', handleDragStart); window.removeEventListener('mousemove', handleMouseMove); window.removeEventListener('mouseup', handleMouseUp); };
  }, [selectedMediaId, isCropping]);

  const handleEditorDrop = (e: React.DragEvent) => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); const draggableElement = document.getElementById(id); if (draggableElement && draggableElement.classList.contains('nexa-media-wrapper')) { let range; if ((document as any).caretRangeFromPoint) { range = (document as any).caretRangeFromPoint(e.clientX, e.clientY); } if (range && contentRef.current?.contains(range.commonAncestorContainer)) { range.insertNode(draggableElement); const editorRect = contentRef.current.getBoundingClientRect(); const dropXRelative = (e.clientX - editorRect.left) / editorRect.width; draggableElement.classList.remove('float-left', 'float-right', 'float-none'); if (dropXRelative < 0.25) { draggableElement.classList.add('float-left'); } else if (dropXRelative > 0.75) { draggableElement.classList.add('float-right'); } else { draggableElement.classList.add('float-none'); } const sel = window.getSelection(); if (sel) sel.removeAllRanges(); } } };
  const handleEditorDragOver = (e: React.DragEvent) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; };

  const lastRange = useRef<Range | null>(null);
  useEffect(() => { const handleSelectionChange = () => { const sel = window.getSelection(); if (sel && sel.rangeCount > 0 && contentRef.current?.contains(sel.anchorNode)) { lastRange.current = sel.getRangeAt(0).cloneRange(); } }; document.addEventListener('selectionchange', handleSelectionChange); return () => document.removeEventListener('selectionchange', handleSelectionChange); }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video' | 'audio' | 'cover' | 'coverVideo') => { const file = e.target.files?.[0]; if (!file) return; const url = URL.createObjectURL(file); if (type === 'cover') { setCoverImage(url); setIsCapturingFrame(false); return; } if (type === 'coverVideo') { setCoverVideo(url); return; } insertMedia(type, url); e.target.value = ''; };

  const insertMedia = (type: string, url: string) => { if (contentRef.current) contentRef.current.focus(); const sel = window.getSelection(); if (lastRange.current && sel) { sel.removeAllRanges(); sel.addRange(lastRange.current); } const uniqueId = `media-${Date.now()}`; let innerHtml = ''; let wrapperStyle = 'width: 300px; height: 200px;'; if (type === 'image') { innerHtml = `<img src="${url}" class="nexa-media-content" alt="Image" style="height: 100%; width: 100%;" />`; } else if (type === 'video') { innerHtml = `<video src="${url}" controls class="nexa-media-content bg-black" style="height: 100%; width: 100%;"></video>`; } else if (type === 'audio') { wrapperStyle = 'width: 300px; height: 54px;'; innerHtml = `<audio src="${url}" controls class="nexa-media-content" style="height: 100%; width: 100%;"></audio>`; } else if (type === 'youtube') { let embedUrl = url; if (url.includes('watch?v=')) embedUrl = `https://www.youtube.com/embed/${url.split('watch?v=')[1].split('&')[0]}`; else if (url.includes('youtu.be/')) embedUrl = `https://www.youtube.com/embed/${url.split('youtu.be/')[1]}`; innerHtml = `<iframe src="${embedUrl}" class="nexa-media-content aspect-video" frameborder="0" allowfullscreen style="height: 100%; width: 100%;"></iframe>`; } const wrapperHtml = `<div id="${uniqueId}" class="nexa-media-wrapper float-none" contenteditable="false" draggable="true" style="${wrapperStyle}">${innerHtml}</div><p><br></p>`; document.execCommand('insertHTML', false, wrapperHtml); };

  const handleYoutube = () => { const url = prompt("URL de YouTube:"); if (url) insertMedia('youtube', url); };
  const captureVideoFrame = () => { const video = videoPreviewRef.current; if (!video) return; if (video.readyState < 2) { alert("Espera a que el vídeo cargue un poco más."); return; } const canvas = document.createElement('canvas'); canvas.width = video.videoWidth; canvas.height = video.videoHeight; const ctx = canvas.getContext('2d'); if (ctx) { ctx.drawImage(video, 0, 0, canvas.width, canvas.height); try { const dataUrl = canvas.toDataURL('image/jpeg', 0.9); setCoverImage(dataUrl); setIsCapturingFrame(false); } catch (e) { console.error("Error capturing frame", e); alert("No se pudo capturar el fotograma."); } } };

  // --- RELATED ARTICLE INSERTION ---
  const insertRelatedArticle = (article: NewsArticle) => {
      if (contentRef.current) contentRef.current.focus();
      
      const sel = window.getSelection();
      if (lastRange.current && sel) {
          sel.removeAllRanges();
          sel.addRange(lastRange.current);
      }

      const uniqueId = `related-${Date.now()}`;

      // Estructura INTERNA de la tarjeta
      const innerHtml = `
        <div class="nexa-related-card" style="border-top: 1px solid #e5e7eb; border-bottom: 1px solid #e5e7eb; padding: 1rem 0; width: 100%;">
            <a href="#" data-article-id="${article.id}" onclick="return false;" style="text-decoration: none; color: inherit; display: flex; gap: 1rem; align-items: center;">
                <div style="width: 100px; height: 60px; flex-shrink: 0; background-color: #f3f4f6; overflow: hidden; border-radius: 4px;">
                    ${article.imageUrl ? `<img src="${article.imageUrl}" style="width: 100%; height: 100%; object-fit: cover;">` : ''}
                </div>
                <div style="display: flex; flex-direction: column; justify-content: center;">
                    <span style="font-size: 10px; font-weight: bold; text-transform: uppercase; color: #9ca3af; margin-bottom: 4px;">EN ${article.category}</span>
                    <h4 style="font-family: serif; font-weight: bold; font-size: 16px; line-height: 1.1; margin: 0; color: #000;">${article.headline}</h4>
                </div>
            </a>
        </div>
      `;

      // ENVOLTORIO DRAGGABLE (nexa-media-wrapper) con OVERLAY DE ARRASTRE
      // El div .nexa-editor-overlay intercepta los clics para asegurar el drag & drop fácil.
      const wrapperHtml = `<div id="${uniqueId}" class="nexa-media-wrapper float-none" contenteditable="false" draggable="true" style="width: 100%; height: auto; display: block; margin: 2rem 0; position: relative;">
        <div class="nexa-editor-overlay"></div>
        ${innerHtml}
      </div><p><br></p>`;

      document.execCommand('insertHTML', false, wrapperHtml);
      setActivePopup(null);
  };

  const filteredRelated = availableArticles.filter(a => a.headline.toLowerCase().includes(relatedSearch.toLowerCase()) && a.id !== initialData?.id).slice(0, 5);

  const handleSubmit = () => {
    const clone = contentRef.current?.cloneNode(true) as HTMLElement;
    if (clone) { 
        // Clean editor specific classes and elements
        clone.querySelectorAll('.nexa-media-selected').forEach(el => { el.classList.remove('nexa-media-selected'); el.classList.remove('nexa-media-audio-selected'); el.classList.remove('nexa-media-fixed-selected'); }); 
        clone.querySelectorAll('.nexa-handle').forEach(el => el.remove()); 
        clone.querySelectorAll('.nexa-rotator').forEach(el => el.remove()); 
        clone.querySelectorAll('.nexa-editor-overlay').forEach(el => el.remove()); // REMOVE OVERLAYS
        clone.querySelectorAll('.nexa-media-cropping').forEach(el => el.classList.remove('nexa-media-cropping')); 
        clone.querySelectorAll('[draggable]').forEach(el => el.removeAttribute('draggable')); 
    }
    let scheduledFor: Date | undefined = undefined;
    if (scheduleDate) { scheduledFor = scheduleTime ? new Date(`${scheduleDate}T${scheduleTime}`) : new Date(`${scheduleDate}T00:00`); }
    onPublish({
      headline: headlineRef.current?.innerHTML || 'Sin Titular',
      headlineConfig: { color: '#000000', scale: 1, align: 'left' },
      content: clone?.innerHTML || '', 
      imageUrl: showCover ? coverImage : '',
      videoUrl: showCover ? coverVideo : '',
      contentWidth,
      layoutMode,
      layoutAlignment,
      backgroundColor,
      category,
      subCategory,
      scheduledFor,
      promotion: {
          enabled: promotionEnabled,
          type: promotionType,
          label: promotionLabel
      },
      badge: badgeText.trim() ? {
          text: badgeText.trim(),
          color: badgeColor
      } : undefined
    });
  };

  return (
    <div className="fixed inset-0 z-[100] bg-white flex flex-col animate-fade-in font-body overflow-hidden">
        <div className="bg-black text-white px-6 py-3 flex items-center justify-between shrink-0 z-50 shadow-md">
            <div className="flex items-center gap-4">
                <button onClick={onClose} className="hover:text-news-red transition-colors flex items-center gap-2 text-xs font-bold uppercase tracking-widest"><ArrowLeft size={16} /> Cancelar</button>
            </div>
            <div className="flex items-center gap-4">
                <select value={category} onChange={e => {setCategory(e.target.value); setSubCategory('');}} className="bg-gray-800 border-none text-white text-xs font-bold uppercase rounded p-2 outline-none cursor-pointer hover:bg-gray-700">
                    {navigationConfig.map(n => <option key={n.id} value={n.label}>{n.label}</option>)}
                </select>
                <select value={subCategory} onChange={e => setSubCategory(e.target.value)} disabled={currentSubItems.length===0} className="bg-gray-800 border-none text-white text-xs font-bold uppercase rounded p-2 outline-none cursor-pointer hover:bg-gray-700 disabled:opacity-50">
                    <option value="">{currentSubItems.length > 0 ? 'Subtema...' : 'General'}</option>
                    {currentSubItems.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <button onClick={handleSubmit} className="bg-white text-black px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-news-red hover:text-white transition-all shadow-lg flex items-center gap-2">
                    <Send size={14} /> Publicar
                </button>
            </div>
        </div>
        <div className="flex-grow flex relative overflow-hidden" onClick={() => setActivePopup(null)}>
            
            {/* SIDEBAR TOOLBAR */}
            <div ref={sidebarRef} onScroll={handleSidebarScroll} className="w-16 bg-gray-100 border-r border-gray-200 flex flex-col items-center py-6 gap-4 shrink-0 z-40 nexa-sidebar-scroll h-full pb-40 overflow-y-auto">
                <button onClick={() => setShowCover(!showCover)} className={`p-3 bg-white rounded-lg shadow transition-colors flex flex-col items-center gap-1 ${showCover ? 'text-news-red border border-red-100' : 'text-gray-400 hover:text-black border border-transparent'}`} title={showCover ? "Ocultar Portada" : "Mostrar Portada"}><PanelTop size={20}/></button>
                <div className="h-px w-8 bg-gray-300 my-2"></div>
                
                {/* INSERT RELATED LINK - MOVED UP HERE FOR VISIBILITY */}
                <button onClick={(e) => togglePopup(e, 'link')} className={`p-3 rounded-lg shadow transition-colors flex flex-col items-center gap-1 ${activePopup === 'link' ? 'bg-black text-white' : 'bg-white text-news-blue hover:bg-blue-50'}`} title="Insertar Noticia Relacionada">
                    <Newspaper size={20}/>
                </button>

                <div className="h-px w-8 bg-gray-300 my-2"></div>

                <button onMouseDown={(e) => {e.preventDefault(); imageInputRef.current?.click()}} className="p-3 bg-white rounded-lg shadow hover:text-news-red" title="Imagen"><ImageIcon size={20} /></button>
                <input type="file" ref={imageInputRef} onChange={e => handleFileUpload(e, 'image')} accept="image/*" className="hidden" />
                <button onMouseDown={(e) => {e.preventDefault(); handleYoutube()}} className="p-3 bg-white rounded-lg shadow hover:text-red-600" title="YouTube"><Video size={20} /></button>
                <button onMouseDown={(e) => {e.preventDefault(); videoInputRef.current?.click()}} className="p-3 bg-white rounded-lg shadow hover:text-news-red" title="Video"><div className="relative"><Video size={20} /><span className="absolute -bottom-1 -right-1 text-[8px] bg-black text-white px-0.5 rounded">MP4</span></div></button>
                <input type="file" ref={videoInputRef} onChange={e => handleFileUpload(e, 'video')} accept="video/*" className="hidden" />
                <button onMouseDown={(e) => {e.preventDefault(); audioInputRef.current?.click()}} className="p-3 bg-white rounded-lg shadow hover:text-news-red" title="Audio"><Mic size={20} /></button>
                <input type="file" ref={audioInputRef} onChange={e => handleFileUpload(e, 'audio')} accept="audio/*" className="hidden" />
                
                <div className="h-px w-8 bg-gray-300 my-2"></div>
                
                {/* PROMOTION TOOL */}
                <button onClick={(e) => togglePopup(e, 'promotion')} className={`p-3 rounded-lg shadow transition-colors ${promotionEnabled ? 'bg-black text-white' : 'bg-white text-news-red hover:bg-red-50'}`} title="Promocionar Noticia">
                    <Megaphone size={20}/>
                </button>

                {/* SCHEDULE TOOL */}
                <button onClick={(e) => togglePopup(e, 'schedule')} className="p-3 bg-white rounded-lg shadow text-orange-500 hover:bg-orange-50"><Clock size={20}/></button>
                
                {/* WIDTH TOGGLE */}
                <button onClick={() => setContentWidth(prev => prev === 'normal' ? 'wide' : 'normal')} className={`p-3 bg-white rounded-lg shadow transition-colors flex flex-col items-center gap-1 ${contentWidth === 'wide' ? 'text-news-red' : 'text-gray-400 hover:text-black'}`} title={contentWidth === 'wide' ? "Reducir Ancho" : "Agrandar Ancho"}>{contentWidth === 'wide' ? <Minimize2 size={20}/> : <Maximize2 size={20}/>}</button>
                
                {/* LAYOUT ALIGNMENT TOGGLE (CENTER vs LEFT/SIDEBAR) */}
                <button 
                    onClick={() => setLayoutAlignment(prev => prev === 'center' ? 'left' : 'center')} 
                    className={`p-3 bg-white rounded-lg shadow transition-colors flex flex-col items-center gap-1 ${layoutAlignment === 'left' ? 'text-news-red border border-red-100' : 'text-gray-400 hover:text-black'}`} 
                    title={layoutAlignment === 'left' ? "Modo Columna + Lateral (Marca)" : "Modo Centrado (Blog)"}
                >
                    {layoutAlignment === 'left' ? <PanelRight size={20}/> : <AlignCenter size={20}/>}
                </button>

                {/* LAYOUT MODE TOGGLE */}
                <button 
                    onClick={() => setLayoutMode(prev => prev === 'card' ? 'flat' : 'card')} 
                    className={`p-3 bg-white rounded-lg shadow transition-colors flex flex-col items-center gap-1 ${layoutMode === 'flat' ? 'text-news-red border border-red-100' : 'text-gray-400 hover:text-black'}`} 
                    title={layoutMode === 'flat' ? "Modo Plano (Sin bordes)" : "Modo Hoja (Con bordes)"}
                >
                    {layoutMode === 'flat' ? <FileText size={20}/> : <Layout size={20}/>}
                </button>

                {/* COLOR TOOL */}
                <button onClick={(e) => togglePopup(e, 'color')} className="p-3 bg-white rounded-lg shadow hover:text-news-red cursor-pointer"><Palette size={20} /></button>

                {/* BADGE TOOL */}
                <button onClick={(e) => togglePopup(e, 'badge')} className={`p-3 bg-white rounded-lg shadow cursor-pointer transition-colors ${badgeText ? 'text-news-red' : 'text-gray-400 hover:text-black'}`} title="Etiqueta de Esquina">
                    <Tag size={20} />
                </button>
            </div>
            
            <div 
                ref={scrollContainerRef} 
                className={`flex-grow overflow-y-auto pb-40 relative scroll-smooth`} 
                onClick={() => { if(contentRef.current && document.activeElement === document.body) contentRef.current.focus(); }} 
                style={{ backgroundColor: layoutMode === 'flat' ? backgroundColor : '#F9FAFB' }}
            >
                <EditorToolbar />
                {selectedMediaId && toolbarPos.visible && (
                    <div className="media-toolbar-popup absolute z-[200] animate-fade-in" style={{ top: toolbarPos.top, left: toolbarPos.left, transform: 'translateX(-50%)' }}>
                        <div className="bg-black text-white rounded-full shadow-2xl p-1.5 flex items-center gap-1 border border-gray-700">
                            <button onMouseDown={(e) => {e.preventDefault(); updateMediaStyle('float', 'none')}} className="p-2 rounded-full hover:bg-gray-800" title="Centro / Romper Texto"><AlignCenter size={16}/></button>
                            <button onMouseDown={(e) => {e.preventDefault(); updateMediaStyle('float', 'left')}} className="p-2 rounded-full hover:bg-gray-800" title="Ajustar Izquierda"><AlignLeft size={16}/></button>
                            <button onMouseDown={(e) => {e.preventDefault(); updateMediaStyle('float', 'right')}} className="p-2 rounded-full hover:bg-gray-800" title="Ajustar Derecha"><AlignRight size={16}/></button>
                            <div className="w-px h-4 bg-gray-700 mx-1"></div>
                            {document.getElementById(selectedMediaId)?.querySelector('img') && ( <button onMouseDown={(e) => {e.preventDefault(); toggleCropMode()}} className={`p-2 rounded-full hover:bg-gray-800 ${isCropping ? 'text-news-red bg-gray-900' : ''}`} title="Modo Recorte (Doble Clic)"><Crop size={16}/></button> )}
                            {!document.getElementById(selectedMediaId)?.querySelector('audio') && !document.getElementById(selectedMediaId)?.classList.contains('nexa-media-fixed-selected') && ( <button onMouseDown={(e) => {e.preventDefault(); updateMediaStyle('rotation', 0)}} className="p-2 rounded-full hover:bg-gray-800" title="Reset Rotación"><RotateCw size={16}/></button> )}
                            <div className="w-px h-4 bg-gray-700 mx-1"></div>
                            <button onMouseDown={(e) => {e.preventDefault(); deleteSelectedMedia()}} className="p-2 rounded-full hover:bg-red-600 text-red-400 hover:text-white transition-colors"><Trash2 size={16}/></button>
                        </div>
                    </div>
                )}
                
                {/* EDITOR CANVAS AREA */}
                <article 
                    className={`px-8 transition-all duration-500 ease-in-out ${
                        layoutAlignment === 'left' 
                            ? 'mr-auto ml-0 max-w-[65%] border-r border-gray-100 pr-12' 
                            : (contentWidth === 'wide' ? 'max-w-6xl mx-auto' : 'max-w-3xl mx-auto')
                    } ${
                        layoutMode === 'flat' 
                            ? 'mt-0 py-8 shadow-none border-none min-h-[100vh]' 
                            : 'mt-12 min-h-[100vh] shadow-xl py-12 border-t-4 border-news-red bg-white'
                    }`} 
                    style={{ backgroundColor: layoutMode === 'flat' ? 'transparent' : (backgroundColor === '#000000' && layoutMode !== 'flat' ? '#000000' : '#FFFFFF') }}
                >
                    <div className="mb-8">
                        {/* BADGE PREVIEW IN EDITOR */}
                        {badgeText && (
                            <div className="mb-4">
                                <span className={`text-xs font-black uppercase text-white px-3 py-1 rounded shadow-sm inline-block ${
                                    badgeColor === 'red' ? 'bg-news-red' : 
                                    badgeColor === 'blue' ? 'bg-news-blue' : 
                                    badgeColor === 'black' ? 'bg-black' : 
                                    badgeColor === 'gold' ? 'bg-yellow-500' : 'bg-green-600'
                                }`}>
                                    {badgeText}
                                </span>
                            </div>
                        )}
                        <h1 ref={headlineRef} contentEditable suppressContentEditableWarning data-placeholder="Titular..." className="mb-6 tracking-tight text-4xl md:text-5xl lg:text-6xl font-serif leading-[1.1] outline-none empty:before:content-[attr(data-placeholder)] focus:bg-blue-50/20 transition-colors rounded" style={{ fontFamily: 'var(--font-head)', fontWeight: 'var(--font-head-weight)', fontStyle: 'var(--font-head-style)', color: getContrastColor(backgroundColor) === 'white' ? 'white' : 'black' }}></h1>
                    </div>
                    
                    {showCover && (
                        <figure className="w-full mb-10 group relative animate-fade-in">
                            <div className="aspect-video bg-gray-100 overflow-hidden shadow-sm rounded-[var(--border-radius)] relative flex items-center justify-center">
                                {!isCapturingFrame && (
                                    <button 
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            if (coverImage || coverVideo) {
                                                setCoverImage('');
                                                setCoverVideo('');
                                            } else {
                                                setShowCover(false);
                                            }
                                        }}
                                        className="absolute top-4 right-4 z-50 bg-white text-gray-500 hover:text-red-600 p-2 rounded-full shadow-md transition-all hover:scale-110 hover:shadow-xl border border-gray-200"
                                        title={coverImage || coverVideo ? "Borrar imagen" : "Eliminar sección de portada"}
                                    >
                                        <X size={20} />
                                    </button>
                                )}

                                {coverImage && !isCapturingFrame ? ( 
                                    <> 
                                        <img src={coverImage} alt="Cover" className="w-full h-full object-cover" /> 
                                        {coverVideo && ( 
                                            <> 
                                                <div className="absolute inset-0 bg-black/20 flex items-center justify-center backdrop-blur-[2px]"> 
                                                    <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/50 shadow-2xl"> 
                                                        <PlayCircle size={40} className="text-white fill-white ml-1" /> 
                                                    </div> 
                                                </div> 
                                                <div className="absolute top-4 left-4 z-20">
                                                    <button onClick={() => setIsCapturingFrame(true)} className="bg-black/80 hover:bg-news-red text-white text-xs font-bold uppercase px-4 py-2 rounded flex items-center gap-2 backdrop-blur-sm transition-colors shadow-lg"> 
                                                        <RefreshCw size={14} /> Recapturar 
                                                    </button> 
                                                </div> 
                                            </> 
                                        )} 
                                    </> 
                                ) : coverVideo || (coverImage && isCapturingFrame) ? ( 
                                    <div className="w-full h-full bg-black flex flex-col items-center justify-center text-white relative group/video"> 
                                        <video ref={videoPreviewRef} src={coverVideo} controls crossOrigin="anonymous" className="w-full h-full object-contain" /> 
                                        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-20 w-full flex flex-col items-center pointer-events-none"> 
                                            <button onClick={captureVideoFrame} className="pointer-events-auto bg-white/90 backdrop-blur-md text-black hover:bg-news-red hover:text-white px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest shadow-2xl flex items-center gap-2 transition-all transform hover:scale-105 active:scale-95 border border-white/50" > 
                                                <Camera size={16} /> Capturar Fotograma 
                                            </button> 
                                            <div className="mt-2 text-center"> 
                                                <span className="bg-black/60 text-white text-[9px] font-bold uppercase px-2 py-1 rounded backdrop-blur-sm shadow-sm">Pausa el vídeo para mejor precisión</span> 
                                            </div> 
                                        </div> 
                                        {!coverImage && ( 
                                            <div className="absolute bottom-4 left-4 bg-red-600 text-white text-xs px-3 py-1 rounded font-bold uppercase flex items-center gap-2"> 
                                                <AlertTriangle size={12} /> Sin Imagen de Portada 
                                            </div> 
                                        )} 
                                        {isCapturingFrame && ( 
                                            <button onClick={() => setIsCapturingFrame(false)} className="absolute top-4 right-4 bg-white/20 hover:bg-white/40 text-white p-2 rounded-full backdrop-blur-sm" title="Cancelar Captura" > 
                                                <X size={16} /> 
                                            </button> 
                                        )} 
                                    </div> 
                                ) : ( 
                                    <div className="flex flex-col items-center justify-center text-gray-300"> 
                                        <ImageIcon size={48} /> 
                                        <p className="text-xs font-bold uppercase mt-2">Portada Principal (Opcional)</p> 
                                    </div> 
                                )}
                                
                                {!isCapturingFrame && ( 
                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 backdrop-blur-sm z-10"> 
                                        <button className="bg-white text-black px-4 py-2 rounded text-xs font-bold uppercase flex items-center gap-2 hover:scale-105 transition-transform shadow-lg" onClick={() => coverInputRef.current?.click()}> 
                                            <ImageIcon size={16}/> {coverImage ? 'Cambiar Imagen' : 'Subir Imagen'} 
                                        </button> 
                                        <button className="bg-white text-black px-4 py-2 rounded text-xs font-bold uppercase flex items-center gap-2 hover:scale-105 transition-transform shadow-lg" onClick={() => coverVideoInputRef.current?.click()}> 
                                            <PlayCircle size={16}/> {coverVideo ? 'Cambiar Vídeo' : 'Subir Vídeo'} 
                                        </button> 
                                        <input type="file" ref={coverInputRef} onChange={e => handleFileUpload(e, 'cover')} accept="image/*" className="hidden" /> 
                                        <input type="file" ref={coverVideoInputRef} onChange={e => handleFileUpload(e, 'coverVideo')} accept="video/*" className="hidden" /> 
                                    </div> 
                                )}
                            </div>
                        </figure>
                    )}

                    <div ref={contentRef} contentEditable suppressContentEditableWarning onDrop={handleEditorDrop} onDragOver={handleEditorDragOver} data-placeholder="Escribe la noticia aquí..." className={`font-serif text-lg md:text-xl leading-relaxed text-justify outline-none min-h-[500px] prose prose-lg max-w-none focus:outline-none ${getContrastColor(backgroundColor) === 'white' ? 'text-white prose-invert' : 'text-gray-900'}`} style={{ fontFamily: 'var(--font-serif)' }}></div>
                </article>
                <div className="h-40"></div>
            </div>

            {/* FLOATING POPUPS - FIXED POSITION (OUTSIDE OF SCROLL) */}
            {activePopup && (
                <div 
                    className="fixed left-16 z-[150] bg-white p-4 rounded-lg shadow-xl border border-gray-200 animate-fade-in"
                    style={{ top: popupTop }}
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    {activePopup === 'link' && (
                        <div className="w-80">
                            <div className="mb-3 border-b border-gray-100 pb-2">
                                <label className="text-xs font-bold uppercase block text-black">Insertar Relacionada</label>
                                <p className="text-[10px] text-gray-400">Busca e inserta una noticia dentro del texto.</p>
                            </div>
                            <div className="relative mb-3">
                                <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400"/>
                                <input 
                                    type="text" 
                                    placeholder="Buscar por titular..." 
                                    value={relatedSearch}
                                    onChange={e => setRelatedSearch(e.target.value)}
                                    className="w-full pl-7 pr-2 py-2 bg-gray-50 border border-gray-200 rounded text-xs outline-none focus:border-black"
                                    autoFocus
                                />
                            </div>
                            <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                                {filteredRelated.length > 0 ? filteredRelated.map(article => (
                                    <button 
                                        key={article.id}
                                        onClick={(e) => {
                                            e.preventDefault();
                                            insertRelatedArticle(article);
                                        }}
                                        className="w-full text-left p-2 hover:bg-gray-50 rounded flex gap-3 border border-transparent hover:border-gray-100 group transition-colors"
                                    >
                                        <div className="w-12 h-12 bg-gray-100 rounded shrink-0 overflow-hidden">
                                            {article.imageUrl && <img src={article.imageUrl} className="w-full h-full object-cover" />}
                                        </div>
                                        <div>
                                            <p className="text-[9px] font-bold uppercase text-gray-400">{article.category}</p>
                                            <p className="text-xs font-bold leading-tight group-hover:text-news-blue line-clamp-2" dangerouslySetInnerHTML={{__html: article.headline}}></p>
                                        </div>
                                    </button>
                                )) : (
                                    <p className="text-center text-xs text-gray-400 py-4">No se encontraron resultados.</p>
                                )}
                            </div>
                        </div>
                    )}

                    {activePopup === 'promotion' && (
                        <div className="w-64">
                            <div className="flex items-center justify-between mb-3 border-b border-gray-100 pb-2">
                                <label className="text-xs font-bold uppercase">Anunciar Noticia</label>
                                <input 
                                    type="checkbox" 
                                    checked={promotionEnabled} 
                                    onChange={e => setPromotionEnabled(e.target.checked)} 
                                    className="cursor-pointer"
                                />
                            </div>
                            {promotionEnabled && (
                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">Formato</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button 
                                                onClick={() => setPromotionType('popup')} 
                                                className={`p-2 rounded border text-[10px] font-bold uppercase flex flex-col items-center gap-1 ${promotionType === 'popup' ? 'border-news-red bg-red-50 text-news-red' : 'border-gray-200 text-gray-500'}`}
                                            >
                                                <Monitor size={14} /> Esquina
                                            </button>
                                            <button 
                                                onClick={() => setPromotionType('footer')} 
                                                className={`p-2 rounded border text-[10px] font-bold uppercase flex flex-col items-center gap-1 ${promotionType === 'footer' ? 'border-news-red bg-red-50 text-news-red' : 'border-gray-200 text-gray-500'}`}
                                            >
                                                <ArrowDownToLine size={14} /> Abajo
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">Etiqueta</label>
                                        <input 
                                            type="text" 
                                            value={promotionLabel} 
                                            onChange={e => setPromotionLabel(e.target.value)} 
                                            className="w-full border p-2 rounded text-xs outline-none focus:border-black"
                                            placeholder="Ej: LEER MÁS"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {activePopup === 'schedule' && (
                        <div className="w-64">
                            <label className="block text-xs font-bold uppercase mb-2">Programar</label>
                            <input type="date" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)} className="w-full border p-2 text-xs rounded mb-2" />
                            <input type="time" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)} className="w-full border p-2 text-xs rounded" />
                        </div>
                    )}

                    {activePopup === 'color' && (
                        <div className="w-48">
                            <label className="block text-xs font-bold uppercase mb-2 text-gray-500">Color de Fondo</label>
                            <div className="flex gap-2 mb-3">
                                <input type="color" value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)} className="w-8 h-8 rounded border border-gray-300 cursor-pointer" />
                                <div className="flex flex-col justify-center"><span className="text-[10px] font-mono text-gray-600 uppercase">{backgroundColor}</span></div>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => setBackgroundColor('#FFFFFF')} className="text-[9px] font-bold bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded">Blanco</button>
                                <button onClick={() => setBackgroundColor('#000000')} className="text-[9px] font-bold bg-black text-white hover:bg-gray-800 px-2 py-1 rounded">Negro</button>
                            </div>
                        </div>
                    )}

                    {activePopup === 'badge' && (
                        <div className="w-64">
                            <label className="block text-xs font-bold uppercase mb-2 text-gray-500">Texto Etiqueta</label>
                            <input 
                                type="text" 
                                value={badgeText} 
                                onChange={(e) => setBadgeText(e.target.value.slice(0, 15).toUpperCase())} 
                                placeholder="EJ: EXCLUSIVA" 
                                className="w-full border p-2 text-xs rounded mb-3 outline-none focus:border-black font-bold uppercase"
                            />
                            <label className="block text-xs font-bold uppercase mb-2 text-gray-500">Color</label>
                            <div className="flex gap-2">
                                <button onClick={() => setBadgeColor('red')} className={`w-6 h-6 rounded-full bg-news-red ${badgeColor === 'red' ? 'ring-2 ring-offset-2 ring-black' : ''}`}></button>
                                <button onClick={() => setBadgeColor('blue')} className={`w-6 h-6 rounded-full bg-news-blue ${badgeColor === 'blue' ? 'ring-2 ring-offset-2 ring-black' : ''}`}></button>
                                <button onClick={() => setBadgeColor('black')} className={`w-6 h-6 rounded-full bg-black ${badgeColor === 'black' ? 'ring-2 ring-offset-2 ring-gray-400' : ''}`}></button>
                                <button onClick={() => setBadgeColor('gold')} className={`w-6 h-6 rounded-full bg-yellow-500 ${badgeColor === 'gold' ? 'ring-2 ring-offset-2 ring-black' : ''}`}></button>
                                <button onClick={() => setBadgeColor('green')} className={`w-6 h-6 rounded-full bg-green-600 ${badgeColor === 'green' ? 'ring-2 ring-offset-2 ring-black' : ''}`}></button>
                            </div>
                            {badgeText && (
                                <div className="mt-3 pt-3 border-t border-gray-100 text-center">
                                    <span className={`text-[10px] font-black uppercase text-white px-2 py-1 rounded shadow-sm inline-block ${
                                        badgeColor === 'red' ? 'bg-news-red' : 
                                        badgeColor === 'blue' ? 'bg-news-blue' : 
                                        badgeColor === 'black' ? 'bg-black' : 
                                        badgeColor === 'gold' ? 'bg-yellow-500' : 'bg-green-600'
                                    }`}>
                                        {badgeText}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    </div>
  );
};

export default AdminPublisher;