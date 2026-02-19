import React, { useState, useEffect, useRef } from 'react';
import { NewsArticle, SiteConfig, NavItem, FooterLink, Subscriber, StaticPage, User, CookieConfig, CarouselItem, HomepageSection, DesignConfig, SystemNotification } from '../types';
import { X, Settings, FileText, Plus, Edit2, Trash2, AlertTriangle, Save, Bell, Check, Globe, Menu, ChevronDown, ChevronRight, Mail, Link as LinkIcon, RefreshCw, Calendar, FileType, Palette, Type, Bold, Italic, RotateCcw, Send, Users, Copy, Clock, Play, BookOpen, Shield, PlusCircle, Search, Cookie, Lock, Share2, Layout, ArrowUp, ArrowDown, Monitor, Smartphone, Ban, CheckCircle, Eye, EyeOff, Link, Filter, Megaphone, Image as ImageIcon, Zap } from 'lucide-react';
import AdminHomepageBuilder from './AdminHomepageBuilder';
import EditorToolbar from './EditorToolbar';
import { DEFAULT_COOKIE_CONFIG, DEFAULT_PAGES, DEFAULT_HOMEPAGE_LAYOUT, DEFAULT_DESIGN_CONFIG } from '../services/constants';
import { authService } from '../services/authService';
import { dbService } from '../services/dbService';

interface AdminDashboardProps {
  onClose: () => void;
  articles: NewsArticle[];
  onEdit: (article: NewsArticle) => void;
  onDelete: (id: string) => void;
  onCreate: () => void;
  config: SiteConfig;
  onSaveConfig: (config: SiteConfig) => void;
}

type Tab = 'content' | 'settings' | 'newsletter' | 'pages' | 'design' | 'users' | 'homepage' | 'notifications';

interface ScheduledCampaign {
  id: string;
  subject: string;
  body: string;
  scheduledAt: string;
  status: 'pending' | 'sent';
}

const RichInput = ({ value, onChange, onKeyDown, className, placeholder, autoFocus }: any) => {
    const ref = useRef<HTMLDivElement>(null);
    const isFocused = useRef(false);
    useEffect(() => { if (ref.current && document.activeElement !== ref.current && ref.current.innerHTML !== value) { ref.current.innerHTML = value || ''; } }, [value]);
    useEffect(() => { if (autoFocus && ref.current) { ref.current.focus(); isFocused.current = true; } }, [autoFocus]);
    useEffect(() => { const el = ref.current; if (!el) return; const observer = new MutationObserver(() => { if (onChange) onChange(el.innerHTML); }); observer.observe(el, { childList: true, subtree: true, characterData: true, attributes: true }); return () => observer.disconnect(); }, [onChange]);
    return ( <div ref={ref} contentEditable suppressContentEditableWarning className={`${className} empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 cursor-text`} onInput={(e) => onChange(e.currentTarget.innerHTML)} onKeyDown={onKeyDown} onFocus={() => isFocused.current = true} onBlur={() => { isFocused.current = false; if(ref.current) onChange(ref.current.innerHTML); }} data-placeholder={placeholder} /> );
};

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onClose, articles, onEdit, onDelete, onCreate, config, onSaveConfig }) => {
  // MOBILE/TABLET LOGIC: Default to 'notifications' if screen is small (< 1024px)
  const [activeTab, setActiveTab] = useState<Tab>(() => window.innerWidth < 1024 ? 'notifications' : 'content');
  
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [siteName, setSiteName] = useState(config.siteName || 'NEXA');
  const [tagline, setTagline] = useState(config.tagline || 'Future Sports');
  const [editionText, setEditionText] = useState(config.editionText);
  const [breakingEnabled, setBreakingEnabled] = useState(config.breakingNews.enabled);
  const [breakingText, setBreakingText] = useState(config.breakingNews.text);
  const [navigation, setNavigation] = useState<NavItem[]>(config.navigation || []);
  const [headerDateOverride, setHeaderDateOverride] = useState(config.headerDateOverride || '');
  const [copyrightText, setCopyrightText] = useState(config.copyrightText || '© {year} NEXA MEDIA. ALL RIGHTS RESERVED.');
  const [footerLinks, setFooterLinks] = useState<FooterLink[]>(config.footerLinks || []);
  const [newsletter, setNewsletter] = useState(config.newsletter);
  const [newFooterLinkName, setNewFooterLinkName] = useState('');
  const [newFooterLinkUrl, setNewFooterLinkUrl] = useState('#');
  const [cookies, setCookies] = useState<CookieConfig>(config.cookies || DEFAULT_COOKIE_CONFIG);
  const [pages, setPages] = useState<StaticPage[]>(config.pages || DEFAULT_PAGES);
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [showBlacklistOnly, setShowBlacklistOnly] = useState(false);
  const [layouts, setLayouts] = useState<Record<string, HomepageSection[]>>(config.layouts || { 'home': config.homepageLayout || DEFAULT_HOMEPAGE_LAYOUT });
  const [layoutCategory, setLayoutCategory] = useState<string>('home');
  const [layoutSubCategory, setLayoutSubCategory] = useState<string>('');
  const [design, setDesign] = useState(config.design || DEFAULT_DESIGN_CONFIG);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [campaignSubject, setCampaignSubject] = useState('');
  const [campaignBody, setCampaignBody] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [scheduledCampaigns, setScheduledCampaigns] = useState<ScheduledCampaign[]>([]);
  const [configSaved, setConfigSaved] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [newSubItemText, setNewSubItemText] = useState<{ [key: string]: string }>({});
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [tempCatName, setTempCatName] = useState('');
  const [editingSubItem, setEditingSubItem] = useState<{catId: string, oldName: string} | null>(null);
  const [tempSubItemName, setTempSubItemName] = useState('');
  const [editingFooterId, setEditingFooterId] = useState<string | null>(null);
  const [tempFooterLabel, setTempFooterLabel] = useState('');
  const [tempFooterUrl, setTempFooterUrl] = useState('');

  // NOTIFICATIONS STATE
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [newNotifTitle, setNewNotifTitle] = useState('');
  const [newNotifMessage, setNewNotifMessage] = useState('');
  const [newNotifImage, setNewNotifImage] = useState('');
  const [newNotifType, setNewNotifType] = useState<'toast' | 'card'>('toast');
  const [newNotifTarget, setNewNotifTarget] = useState<'all' | 'subscribers'>('all');
  const [notifDate, setNotifDate] = useState('');
  const [notifTime, setNotifTime] = useState('');
  const [notifShowOnEntry, setNotifShowOnEntry] = useState(false);

  // CONTENT FILTERS
  const [contentSearch, setContentSearch] = useState('');
  const [contentCategory, setContentCategory] = useState('');
  const [contentSubCategory, setContentSubCategory] = useState('');
  const [contentSort, setContentSort] = useState<'desc' | 'asc'>('desc');

  const subjectRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const siteNameRef = useRef<HTMLDivElement>(null);
  const taglineRef = useRef<HTMLDivElement>(null);
  const editionTextRef = useRef<HTMLDivElement>(null);
  const headerDateRef = useRef<HTMLDivElement>(null);
  const copyrightRef = useRef<HTMLDivElement>(null);
  const nlTitleRef = useRef<HTMLDivElement>(null);
  const nlSubtitleRef = useRef<HTMLDivElement>(null);
  const nlDescRef = useRef<HTMLDivElement>(null);
  const ckTitleRef = useRef<HTMLDivElement>(null);
  const ckDescRef = useRef<HTMLDivElement>(null);

  useEffect(() => { 
      const storedSubs = localStorage.getItem('nexa_subscribers'); 
      if (storedSubs) { setSubscribers(JSON.parse(storedSubs)); } 
      const storedCampaigns = localStorage.getItem('nexa_scheduled_campaigns'); 
      if (storedCampaigns) { setScheduledCampaigns(JSON.parse(storedCampaigns)); } 
      if (authService.getAllUsers) { setUsers(authService.getAllUsers()); } 
      // Load Notifications
      setNotifications(dbService.getLocalNotifications());
  }, []);

  useEffect(() => { 
      if (activeTab === 'newsletter') { if (subjectRef.current) subjectRef.current.innerHTML = campaignSubject; if (bodyRef.current) bodyRef.current.innerHTML = campaignBody; } 
      if (activeTab === 'settings') { const updateRefIfNotFocused = (ref: React.RefObject<HTMLDivElement>, value: string) => { if (ref.current && document.activeElement !== ref.current) { ref.current.innerHTML = value; } }; updateRefIfNotFocused(siteNameRef, siteName); updateRefIfNotFocused(taglineRef, tagline); updateRefIfNotFocused(editionTextRef, editionText); updateRefIfNotFocused(headerDateRef, headerDateOverride); updateRefIfNotFocused(copyrightRef, copyrightText); updateRefIfNotFocused(nlTitleRef, newsletter.title); updateRefIfNotFocused(nlSubtitleRef, newsletter.subtitle); updateRefIfNotFocused(nlDescRef, newsletter.description); updateRefIfNotFocused(ckTitleRef, cookies.title); updateRefIfNotFocused(ckDescRef, cookies.description); } 
      if (activeTab === 'users') { if (authService.getAllUsers) { setUsers(authService.getAllUsers()); } } 
      if (activeTab === 'notifications') { setNotifications(dbService.getLocalNotifications()); }
  }, [activeTab, newsletter, siteName, tagline, editionText, headerDateOverride, copyrightText, campaignSubject, campaignBody, cookies, articles]);
  
  useEffect(() => { if (activeTab === 'newsletter' && campaignSubject === '' && subjectRef.current) { subjectRef.current.innerHTML = ''; } if (activeTab === 'newsletter' && campaignBody === '' && bodyRef.current) { bodyRef.current.innerHTML = ''; } }, [campaignSubject, campaignBody, activeTab]);

  const handleSaveSettings = (e: React.FormEvent) => { e.preventDefault(); const newConfig: SiteConfig = { ...config, siteName, tagline, editionText, headerDateOverride, copyrightText, breakingNews: { enabled: breakingEnabled, text: breakingText, }, navigation, footerLinks, newsletter, cookies, design, pages, layouts, }; delete (newConfig as any).homepageLayout; onSaveConfig(newConfig); setConfigSaved(true); setTimeout(() => setConfigSaved(false), 2000); };
  const handleResetDesign = () => { if(window.confirm('¿Estás seguro? Esto borrará tus cambios de diseño y volverá al estilo original de NEXA.')) { setDesign(DEFAULT_DESIGN_CONFIG); } };
  const handleSendNow = () => { if (subscribers.length === 0) { alert("No tienes suscriptores para enviar."); return; } if (!campaignSubject || !campaignBody) { alert("Completa el asunto y el mensaje."); return; } const emails = subscribers.map(s => s.email).join(','); const tempDiv = document.createElement("div"); tempDiv.innerHTML = campaignBody; const plainBody = tempDiv.innerText || tempDiv.textContent || ""; const mailto = `mailto:?bcc=${emails}&subject=${encodeURIComponent(campaignSubject)}&body=${encodeURIComponent(plainBody)}`; window.location.href = mailto; if(confirm("¿Se abrió tu gestor de correo? Si es así, limpiaremos el formulario.")) { setCampaignSubject(''); setCampaignBody(''); } };
  const handleScheduleCampaign = () => { if (!campaignSubject || !campaignBody || !scheduleDate || !scheduleTime) { alert("Para programar, completa asunto, mensaje, fecha y hora."); return; } const scheduledDateTime = new Date(`${scheduleDate}T${scheduleTime}`); const newCampaign: ScheduledCampaign = { id: Date.now().toString(), subject: campaignSubject, body: campaignBody, scheduledAt: scheduledDateTime.toISOString(), status: 'pending' }; const updated = [...scheduledCampaigns, newCampaign]; setScheduledCampaigns(updated); localStorage.setItem('nexa_scheduled_campaigns', JSON.stringify(updated)); setCampaignSubject(''); setCampaignBody(''); setScheduleDate(''); setScheduleTime(''); alert("Campaña guardada en la lista de programadas."); };
  const executeScheduledCampaign = (campaign: ScheduledCampaign) => { if (subscribers.length === 0) { alert("No hay suscriptores."); return; } const emails = subscribers.map(s => s.email).join(','); const tempDiv = document.createElement("div"); tempDiv.innerHTML = campaign.body; const plainBody = tempDiv.innerText || tempDiv.textContent || ""; const mailto = `mailto:?bcc=${emails}&subject=${encodeURIComponent(campaign.subject)}&body=${encodeURIComponent(plainBody)}`; window.location.href = mailto; const updated = scheduledCampaigns.map(c => c.id === campaign.id ? { ...c, status: 'sent' as const } : c); setScheduledCampaigns(updated); localStorage.setItem('nexa_scheduled_campaigns', JSON.stringify(updated)); };
  const deleteScheduledCampaign = (id: string) => { if(confirm("¿Eliminar esta campaña programada?")) { const updated = scheduledCampaigns.filter(c => c.id !== id); setScheduledCampaigns(updated); localStorage.setItem('nexa_scheduled_campaigns', JSON.stringify(updated)); } };
  const copyEmails = () => { const emails = subscribers.map(s => s.email).join(', '); navigator.clipboard.writeText(emails); alert("Lista de correos copiada al portapapeles. Puedes pegarla en CCO en tu gestor de correo."); };
  const removeSubscriber = (email: string) => { if (confirm(`¿Eliminar a ${email}?`)) { const newList = subscribers.filter(s => s.email !== email); setSubscribers(newList); localStorage.setItem('nexa_subscribers', JSON.stringify(newList)); } };
  const updatePage = (id: string, field: string, value: string) => { setPages(prev => prev.map(p => { if (p.id === id) { return { ...p, [field]: value }; } return p; })); if (field === 'title') { const page = pages.find(p => p.id === id); if (page) { const cleanVal = value.replace(/<[^>]*>?/gm, ''); const linkUrl = `#page-${page.slug}`; setFooterLinks(prev => prev.map(l => { if (l.url === linkUrl) return { ...l, label: cleanVal }; return l; })); } } };
  const createPage = () => { const newId = `page-${Date.now()}`; const slug = `nueva-pagina-${Date.now().toString().slice(-4)}`; const newPage: StaticPage = { id: newId, slug: slug, title: 'Nueva Página', content: '<h2>Título de la página</h2><p>Contenido aquí...</p>', backgroundColor: '#FFFFFF' }; setPages(prev => [...prev, newPage]); setFooterLinks(prev => [...prev, { id: `auto-footer-${Date.now()}`, label: 'Nueva Página', url: `#page-${slug}` }]); setSelectedPageId(newId); };
  const deletePage = () => { if(!selectedPageId) return; if(confirm("¿Eliminar esta página?")) { const page = pages.find(p => p.id === selectedPageId); if (page) { const linkUrl = `#page-${page.slug}`; setFooterLinks(prev => prev.filter(l => l.url !== linkUrl)); } setPages(prev => prev.filter(p => p.id !== selectedPageId)); setSelectedPageId(null); } };
  const updatePageSlug = (val: string) => { if(!selectedPageId) return; const page = pages.find(p => p.id === selectedPageId); const oldSlug = page?.slug; setPages(prev => prev.map(p => { if(p.id === selectedPageId) return {...p, slug: val}; return p; })); if (oldSlug) { const oldUrl = `#page-${oldSlug}`; const newUrl = `#page-${val}`; setFooterLinks(prev => prev.map(l => { if (l.url === oldUrl) return { ...l, url: newUrl }; return l; })); } };
  const isPageInFooter = (page: StaticPage) => footerLinks.some(l => l.url === `#page-${page.slug}`);
  const togglePageFooter = (page: StaticPage) => { const linkUrl = `#page-${page.slug}`; if (isPageInFooter(page)) { setFooterLinks(prev => prev.filter(l => l.url !== linkUrl)); } else { const cleanTitle = page.title.replace(/<[^>]*>?/gm, ''); setFooterLinks(prev => [...prev, { id: `auto-footer-${Date.now()}`, label: cleanTitle, url: linkUrl }]); } };
  const toggleUserRole = (userId: string, currentRole: 'admin' | 'user') => { const newRole = currentRole === 'admin' ? 'user' : 'admin'; const success = authService.updateUserRole(userId, newRole); if (success) { setUsers(authService.getAllUsers()); } else { alert("No se pudo cambiar el rol (Protección de Admin Maestro)."); } };
  const toggleUserBan = (userId: string, currentBanState: boolean) => { const success = authService.toggleUserBan(userId, !currentBanState); if (success) { setUsers(authService.getAllUsers()); } else { alert("No se puede banear a un administrador."); } };
  const handleDeleteUser = (userId: string) => { if (confirm("¿Eliminar usuario permanentemente?")) { const success = authService.deleteUser(userId); if (success) { setUsers(authService.getAllUsers()); } else { alert("No se puede eliminar al Admin Maestro."); } } };
  const addCategory = () => { if (!newCatName.trim()) return; const newNav: NavItem = { id: newCatName.trim(), label: newCatName.trim(), subItems: [] }; setNavigation([...navigation, newNav]); setNewCatName(''); };
  const removeCategory = (id: string) => { setNavigation(navigation.filter(item => item.id !== id)); };
  const startEditCategory = (item: NavItem) => { setEditingCatId(item.id); setTempCatName(item.label); };
  const saveCategory = () => { if (!editingCatId || !tempCatName.trim()) return; setNavigation(navigation.map(item => { if (item.id === editingCatId) { return { ...item, label: tempCatName.trim() }; } return item; })); setEditingCatId(null); };
  const addSubItem = (catId: string) => { const text = newSubItemText[catId]; if (!text?.trim()) return; setNavigation(navigation.map(cat => { if (cat.id === catId) { return { ...cat, subItems: [...cat.subItems, text.trim()] }; } return cat; })); setNewSubItemText({ ...newSubItemText, [catId]: '' }); };
  const addPageSubItem = (catId: string, pageSlug: string) => { if (!pageSlug) return; setNavigation(navigation.map(cat => { if (cat.id === catId) { return { ...cat, subItems: [...cat.subItems, `page:${pageSlug}`] }; } return cat; })); };
  const removeSubItem = (catId: string, subItem: string) => { setNavigation(navigation.map(cat => { if (cat.id === catId) { return { ...cat, subItems: cat.subItems.filter(s => s !== subItem) }; } return cat; })); };
  const startEditSubItem = (catId: string, oldName: string) => { setEditingSubItem({ catId, oldName }); setTempSubItemName(oldName); };
  const saveSubItem = () => { if (!editingSubItem || !tempSubItemName.trim()) return; setNavigation(navigation.map(cat => { if (cat.id === editingSubItem.catId) { const newSubItems = cat.subItems.map(s => s === editingSubItem.oldName ? tempSubItemName.trim() : s); return { ...cat, subItems: newSubItems }; } return cat; })); setEditingSubItem(null); };
  const addFooterLink = () => { if (!newFooterLinkName.trim()) return; setFooterLinks([...footerLinks, { id: Date.now().toString(), label: newFooterLinkName, url: newFooterLinkUrl }]); setNewFooterLinkName(''); setNewFooterLinkUrl('#'); };
  const addPageFooterLink = (e: React.ChangeEvent<HTMLSelectElement>) => { const slug = e.target.value; if (!slug) return; const page = pages.find(p => p.slug === slug); if (page) { setFooterLinks([...footerLinks, { id: Date.now().toString(), label: page.title.replace(/<[^>]*>?/gm, ''), url: `#page-${page.slug}` }]); } };
  const removeFooterLink = (id: string) => { setFooterLinks(footerLinks.filter(l => l.id !== id)); };
  const startEditFooter = (link: FooterLink) => { setEditingFooterId(link.id); setTempFooterLabel(link.label); setTempFooterUrl(link.url); };
  const saveFooter = () => { if (!editingFooterId || !tempFooterLabel.trim()) return; setFooterLinks(footerLinks.map(l => { if (l.id === editingFooterId) { return { ...l, label: tempFooterLabel, url: tempFooterUrl }; } return l; })); setEditingFooterId(null); };
  const addCarouselSlide = () => { const newSlide: CarouselItem = { id: Date.now().toString(), headline: 'Nuevo Titular Exclusivo', image: 'https://source.unsplash.com/random/800x600?sports', tag: 'Insider' }; const currentItems = newsletter.carouselItems || []; setNewsletter({ ...newsletter, carouselItems: [...currentItems, newSlide] }); };
  const removeCarouselSlide = (id: string) => { const currentItems = newsletter.carouselItems || []; setNewsletter({ ...newsletter, carouselItems: currentItems.filter(item => item.id !== id) }); };
  const updateCarouselSlide = (id: string, field: keyof CarouselItem, value: string) => { const currentItems = newsletter.carouselItems || []; setNewsletter({ ...newsletter, carouselItems: currentItems.map(item => item.id === id ? { ...item, [field]: value } : item) }); };
  const stripHtml = (html: string) => { const tmp = document.createElement("DIV"); tmp.innerHTML = html; return tmp.textContent || tmp.innerText || ""; };
  const getActiveLayoutKey = () => { if (layoutCategory === 'home') return 'home'; if (layoutSubCategory) return `${layoutCategory}/${layoutSubCategory}`; return layoutCategory; };
  const currentNavCategory = navigation.find(n => n.label === layoutCategory);
  const getEditorProps = (ref: React.RefObject<HTMLDivElement>, updateFn: (val: string) => void, placeholder: string) => ({ ref, contentEditable: true, onInput: (e: React.FormEvent<HTMLDivElement>) => updateFn(e.currentTarget.innerHTML), onBlur: (e: React.FocusEvent<HTMLDivElement>) => updateFn(e.currentTarget.innerHTML), className: "w-full bg-white border border-gray-200 p-3 text-sm rounded focus:border-black outline-none transition-all empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 cursor-text", "data-placeholder": placeholder });
  const filteredUsers = users.filter(u => { const matchesSearch = u.name.toLowerCase().includes(userSearch.toLowerCase()) || u.email.toLowerCase().includes(userSearch.toLowerCase()); if (showBlacklistOnly) { return matchesSearch && u.isBanned; } return matchesSearch; });

  const filteredArticles = articles.filter(a => {
      const matchesSearch = (a.headline || '').toLowerCase().includes(contentSearch.toLowerCase());
      const matchesCategory = contentCategory ? a.category === contentCategory : true;
      const matchesSub = contentSubCategory ? a.subCategory === contentSubCategory : true;
      return matchesSearch && matchesCategory && matchesSub;
  }).sort((a, b) => {
      const dateA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const dateB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return contentSort === 'desc' ? dateB - dateA : dateA - dateB;
  });

  const currentContentCatObj = navigation.find(n => n.label === contentCategory);

  const handleCreateNotification = async () => {
      if (!newNotifTitle.trim() || !newNotifMessage.trim()) {
          alert("Debes completar título y mensaje.");
          return;
      }

      let scheduledFor: string | undefined = undefined;
      if (notifDate) {
          scheduledFor = notifTime ? `${notifDate}T${notifTime}` : `${notifDate}T00:00`;
      }

      const notif: SystemNotification = {
          id: `notif-${Date.now()}`,
          title: newNotifTitle,
          message: newNotifMessage,
          imageUrl: newNotifImage,
          type: newNotifType,
          target: newNotifTarget,
          active: true,
          createdAt: new Date().toISOString(),
          scheduledFor,
          showOnEntry: notifShowOnEntry
      };

      await dbService.createNotification(notif);
      setNotifications(dbService.getLocalNotifications());
      
      // Reset Form
      setNewNotifTitle('');
      setNewNotifMessage('');
      setNewNotifImage('');
      setNotifDate('');
      setNotifTime('');
      setNotifShowOnEntry(false);
      
      alert("Notificación enviada con éxito.");
  };

  const handleDeleteNotification = async (id: string) => {
      if (confirm("¿Eliminar esta notificación?")) {
          const updatedList = await dbService.deleteNotification(id);
          setNotifications(updatedList);
      }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      
      {/* CONFIRM DELETE MODAL */}
      {deleteId && (
        <div className="fixed inset-0 z-[250] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white w-full max-w-sm rounded-xl overflow-hidden shadow-2xl">
                <div className="bg-red-50 p-6 flex flex-col items-center text-center border-b border-red-100">
                    <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-3">
                        <Trash2 size={24} />
                    </div>
                    <h3 className="font-serif font-black text-xl uppercase text-red-700">¿Eliminar Noticia?</h3>
                </div>
                <div className="p-6">
                    <p className="text-gray-600 text-sm text-center mb-6">
                        Estás a punto de borrar permanentemente esta noticia. Esta acción es irreversible.
                    </p>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setDeleteId(null)} 
                            className="flex-1 py-3 border border-gray-200 rounded-lg text-xs font-bold uppercase text-gray-500 hover:bg-gray-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button 
                            onClick={() => { onDelete(deleteId); setDeleteId(null); }} 
                            className="flex-1 py-3 bg-red-600 text-white rounded-lg text-xs font-bold uppercase hover:bg-red-700 transition-colors shadow-lg"
                        >
                            Confirmar
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}

      <div className="bg-gray-100 w-full max-w-6xl h-[90vh] rounded-xl shadow-2xl flex overflow-hidden border border-gray-800 relative">
        
        {/* DESKTOP SIDEBAR - Changed to lg:flex (Hidden on Mobile/Tablet) */}
        <div className="w-64 bg-black text-white flex flex-col justify-between p-6 shrink-0 hidden lg:flex">
          <div>
            <h2 className="font-serif font-black italic text-3xl tracking-tighter mb-8">{stripHtml(siteName)}<span className="text-news-red">.</span> <span className="text-gray-500 text-sm not-italic font-sans tracking-widest block mt-1">ADMIN</span></h2>
            <nav className="space-y-2">
              <button onClick={() => setActiveTab('content')} className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${activeTab === 'content' ? 'bg-news-red text-white' : 'text-gray-400 hover:bg-gray-900 hover:text-white'}`}><FileText size={18} /> Noticias</button>
              <button onClick={() => setActiveTab('homepage')} className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${activeTab === 'homepage' ? 'bg-news-red text-white' : 'text-gray-400 hover:bg-gray-900 hover:text-white'}`}><Layout size={18} /> Diseños</button>
              <button onClick={() => setActiveTab('pages')} className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${activeTab === 'pages' ? 'bg-news-red text-white' : 'text-gray-400 hover:bg-gray-900 hover:text-white'}`}><BookOpen size={18} /> Páginas</button>
              <button onClick={() => setActiveTab('newsletter')} className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${activeTab === 'newsletter' ? 'bg-news-red text-white' : 'text-gray-400 hover:bg-gray-900 hover:text-white'}`}><Mail size={18} /> Newsletter</button>
              <button onClick={() => setActiveTab('notifications')} className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${activeTab === 'notifications' ? 'bg-news-red text-white' : 'text-gray-400 hover:bg-gray-900 hover:text-white'}`}><Megaphone size={18} /> Alertas</button>
              <button onClick={() => setActiveTab('settings')} className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${activeTab === 'settings' ? 'bg-news-red text-white' : 'text-gray-400 hover:bg-gray-900 hover:text-white'}`}><Settings size={18} /> Editor Total</button>
              <button onClick={() => setActiveTab('design')} className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${activeTab === 'design' ? 'bg-news-red text-white' : 'text-gray-400 hover:bg-gray-900 hover:text-white'}`}><Palette size={18} /> Diseño Visual</button>
              <button onClick={() => setActiveTab('users')} className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${activeTab === 'users' ? 'bg-news-red text-white' : 'text-gray-400 hover:bg-gray-900 hover:text-white'}`}><Shield size={18} /> Usuarios</button>
            </nav>
          </div>
          <div className="text-[10px] text-gray-600 uppercase tracking-widest">NEXA CMS v3.5</div>
        </div>

        <div className="flex-grow flex flex-col bg-white overflow-hidden relative">
          <div className="h-16 border-b border-gray-200 flex items-center justify-between px-6 bg-white shrink-0 z-20">
            <h3 className="font-bold uppercase tracking-widest text-sm text-gray-500"> {activeTab === 'content' ? 'Gestión de Contenido' : activeTab === 'settings' ? 'Constructor de Sitio Web' : activeTab === 'newsletter' ? 'Email Marketing' : activeTab === 'design' ? 'Diseño y Apariencia' : activeTab === 'users' ? 'Gestión de Administradores' : activeTab === 'homepage' ? 'Gestor de Diseños' : activeTab === 'notifications' ? 'Sistema de Alertas' : 'Páginas Estáticas'} </h3>
            <div className="flex items-center gap-4">
               
               {/* MOBILE/TABLET MENU - Shown on screens smaller than LG */}
               <div className="lg:hidden flex bg-gray-100 rounded p-1">
                  <button onClick={() => setActiveTab('notifications')} className={`p-2 rounded ${activeTab === 'notifications' ? 'bg-white shadow' : ''}`} title="Enviar Alerta"><Megaphone size={16}/></button>
                  <button onClick={() => setActiveTab('users')} className={`p-2 rounded ${activeTab === 'users' ? 'bg-white shadow' : ''}`} title="Gestión Usuarios"><Shield size={16}/></button>
               </div>

               <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-black"> <X size={20} /> </button>
            </div>
          </div>
          <div className="flex-grow overflow-y-auto bg-gray-50">
            {activeTab === 'content' && (
              <div className="space-y-6 max-w-5xl mx-auto p-6 md:p-8">
                <div className="flex justify-between items-center">
                   <div className="flex items-center gap-4">
                      <span className="text-4xl font-serif font-black">{filteredArticles.length}</span>
                      <span className="text-xs font-bold uppercase text-gray-400 tracking-widest hidden md:inline">Artículos Encontrados</span>
                   </div>
                   <button onClick={onCreate} className="bg-black hover:bg-news-red text-white px-4 md:px-6 py-3 rounded-lg flex items-center gap-2 text-xs font-bold uppercase tracking-widest transition-colors shadow-lg"> <Plus size={16} /> <span className="hidden md:inline">Nueva Noticia</span> </button>
                </div>

                <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm space-y-4 animate-fade-in">
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                        <input 
                            type="text" 
                            placeholder="Buscar por titular..." 
                            value={contentSearch}
                            onChange={e => setContentSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:border-black"
                        />
                    </div>
                    <div className="flex flex-col md:flex-row gap-2">
                        <div className="flex-grow flex gap-2">
                            <select 
                                value={contentCategory}
                                onChange={e => { setContentCategory(e.target.value); setContentSubCategory(''); }}
                                className="bg-white border border-gray-200 text-xs font-bold uppercase rounded-lg p-2.5 outline-none focus:border-black flex-grow hover:bg-gray-50 cursor-pointer"
                            >
                                <option value="">Todas las Categorías</option>
                                {navigation.map(n => <option key={n.id} value={n.label}>{n.label}</option>)}
                            </select>

                            {currentContentCatObj && currentContentCatObj.subItems.length > 0 && (
                                <select
                                    value={contentSubCategory}
                                    onChange={e => setContentSubCategory(e.target.value)}
                                    className="bg-white border border-gray-200 text-xs font-bold uppercase rounded-lg p-2.5 outline-none focus:border-black flex-grow hover:bg-gray-50 cursor-pointer"
                                >
                                    <option value="">Todos los Subtemas</option>
                                    {currentContentCatObj.subItems.map(s => (
                                         <option key={s} value={s}>{s.replace('page:', 'Página: ')}</option>
                                    ))}
                                </select>
                            )}
                        </div>

                        <button 
                            onClick={() => setContentSort(prev => prev === 'desc' ? 'asc' : 'desc')}
                            className="bg-white border border-gray-200 p-2.5 rounded-lg hover:bg-gray-50 hover:border-black transition-all flex items-center gap-2 justify-center"
                            title={contentSort === 'desc' ? "Orden: Más recientes primero" : "Orden: Más antiguos primero"}
                        >
                            <span className="text-[10px] font-bold uppercase">{contentSort === 'desc' ? 'Recientes' : 'Antiguos'}</span>
                            {contentSort === 'desc' ? <ArrowDown size={16} /> : <ArrowUp size={16} />}
                        </button>
                    </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Noticia</th>
                        <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500 hidden md:table-cell">Categoría</th>
                        <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500 hidden md:table-cell">Fecha</th>
                        <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredArticles.map(article => (
                        <tr key={article.id} className="hover:bg-gray-50 transition-colors group">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-gray-200 rounded overflow-hidden flex-shrink-0 hidden md:block"> {article.imageUrl && <img src={article.imageUrl} alt="" className="w-full h-full object-cover" />} </div>
                              <div>
                                <span className="font-serif font-bold text-base md:text-lg leading-tight line-clamp-1 block">{stripHtml(article.headline)}</span>
                                <span className="md:hidden text-[10px] uppercase text-gray-400 mt-1 block">{article.category}</span>
                                {article.scheduledFor && <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase text-orange-500 mt-1"><Clock size={10} /> Programado</span>}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 hidden md:table-cell"> 
                              <span className="inline-block bg-gray-100 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wide text-gray-600 mb-1">{article.category}</span>
                              {article.subCategory && <span className="block text-[9px] text-gray-400 uppercase">{article.subCategory}</span>}
                          </td>
                          <td className="px-6 py-4 text-xs font-medium text-gray-500 hidden md:table-cell"> {article.scheduledFor ? <span className="text-orange-500">{new Date(article.scheduledFor).toLocaleDateString()}</span> : new Date(article.timestamp).toLocaleDateString()} </td>
                          <td className="px-6 py-4 text-right">
                             <div className="flex items-center justify-end gap-2">
                                <button onClick={() => onEdit(article)} className="p-2 hover:bg-blue-50 text-gray-400 hover:text-blue-600 rounded transition-colors" title="Editar"><Edit2 size={16} /></button>
                                <button onClick={() => setDeleteId(article.id)} className="p-2 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded transition-colors" title="Eliminar"><Trash2 size={16} /></button>
                             </div>
                          </td>
                        </tr>
                      ))}
                      {filteredArticles.length === 0 && (<tr><td colSpan={4} className="px-6 py-12 text-center text-gray-400 text-sm">No se encontraron noticias con estos criterios.</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {activeTab === 'notifications' && (
                <div className="max-w-6xl mx-auto p-6 md:p-8 space-y-8">
                    {/* CREAR NOTIFICACIÓN */}
                    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                        <div className="flex items-center gap-3 mb-6 border-b border-gray-100 pb-4">
                            <div className="p-2 bg-black text-white rounded-lg"><Megaphone size={20} /></div>
                            <div>
                                <h3 className="font-bold uppercase tracking-widest text-sm text-black">Enviar Nueva Alerta</h3>
                                <p className="text-xs text-gray-500">Notifica a tus usuarios en tiempo real.</p>
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Título</label>
                                    <input type="text" value={newNotifTitle} onChange={e => setNewNotifTitle(e.target.value)} className="w-full bg-gray-50 border border-gray-200 p-3 text-sm rounded outline-none focus:border-black font-bold" placeholder="¡Última Hora!" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Mensaje</label>
                                    <textarea value={newNotifMessage} onChange={e => setNewNotifMessage(e.target.value)} className="w-full bg-gray-50 border border-gray-200 p-3 text-sm rounded outline-none focus:border-black h-24 resize-none" placeholder="Escribe el contenido de la alerta..." />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">URL de Imagen (Opcional)</label>
                                    <input type="text" value={newNotifImage} onChange={e => setNewNotifImage(e.target.value)} className="w-full bg-gray-50 border border-gray-200 p-3 text-sm rounded outline-none focus:border-black" placeholder="https://..." />
                                </div>
                            </div>
                            
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Tipo de Alerta</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button 
                                                onClick={() => setNewNotifType('toast')} 
                                                className={`p-3 rounded-lg border flex flex-col items-center gap-1 transition-all ${newNotifType === 'toast' ? 'border-news-red bg-red-50 text-news-red' : 'border-gray-200 hover:border-gray-400 text-gray-500'}`}
                                            >
                                                <Bell size={20} />
                                                <span className="text-[10px] font-bold uppercase">Toast</span>
                                            </button>
                                            <button 
                                                onClick={() => setNewNotifType('card')} 
                                                className={`p-3 rounded-lg border flex flex-col items-center gap-1 transition-all ${newNotifType === 'card' ? 'border-news-red bg-red-50 text-news-red' : 'border-gray-200 hover:border-gray-400 text-gray-500'}`}
                                            >
                                                <Layout size={20} />
                                                <span className="text-[10px] font-bold uppercase">Carta</span>
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Audiencia</label>
                                        <select 
                                            value={newNotifTarget} 
                                            onChange={(e) => setNewNotifTarget(e.target.value as any)}
                                            className="w-full bg-white border border-gray-200 p-3 text-sm rounded outline-none focus:border-black"
                                        >
                                            <option value="all">Todos</option>
                                            <option value="subscribers">Suscritos</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="bg-gray-50 p-4 rounded border border-gray-200">
                                    <div className="flex items-center gap-2 mb-3">
                                        <Clock size={16} className="text-black" />
                                        <span className="text-xs font-bold uppercase">Programación (Opcional)</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <input type="date" value={notifDate} onChange={e => setNotifDate(e.target.value)} className="w-full bg-white border border-gray-200 p-2 text-xs rounded" />
                                        <input type="time" value={notifTime} onChange={e => setNotifTime(e.target.value)} className="w-full bg-white border border-gray-200 p-2 text-xs rounded" />
                                    </div>
                                </div>

                                <div className="flex items-start gap-2 bg-gray-50 p-4 rounded border border-gray-200">
                                    <input 
                                        type="checkbox" 
                                        id="showOnEntry" 
                                        checked={notifShowOnEntry}
                                        onChange={e => setNotifShowOnEntry(e.target.checked)}
                                        className="mt-1"
                                    />
                                    <label htmlFor="showOnEntry" className="text-xs text-gray-700 cursor-pointer">
                                        <span className="font-bold uppercase block text-black">Mostrar al entrar</span>
                                        Si está marcado, esta alerta tendrá prioridad y se mostrará al cargar la página si el usuario no la ha visto.
                                    </label>
                                </div>

                                <div className="pt-2">
                                    <button onClick={handleCreateNotification} className="w-full bg-black text-white py-4 rounded-lg font-bold uppercase tracking-widest hover:bg-news-red transition-all shadow-lg flex items-center justify-center gap-2">
                                        <Send size={16} /> Enviar Alerta
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* HISTORIAL */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                        <div className="p-4 border-b border-gray-100 bg-gray-50">
                            <h4 className="font-bold uppercase tracking-widest text-xs text-gray-500">Historial de Notificaciones</h4>
                        </div>
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr>
                                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Mensaje</th>
                                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Configuración</th>
                                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Fecha Prog.</th>
                                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500 text-right">Acción</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {notifications.map(notif => (
                                    <tr key={notif.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4">
                                            <span className="font-bold text-sm block">{notif.title}</span>
                                            <span className="text-xs text-gray-500 block truncate max-w-[200px]">{notif.message}</span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1">
                                                <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded w-fit ${notif.type === 'card' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                                                    {notif.type === 'card' ? 'Carta' : 'Toast'}
                                                </span>
                                                {notif.showOnEntry && <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded bg-red-100 text-red-600 w-fit flex items-center gap-1"><Zap size={8}/> Prioridad</span>}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-xs font-mono uppercase text-gray-500">
                                            {notif.scheduledFor ? new Date(notif.scheduledFor).toLocaleString() : <span className="text-gray-400 italic">Inmediata</span>}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button onClick={() => handleDeleteNotification(notif.id)} className="text-gray-400 hover:text-red-600 p-2 hover:bg-red-50 rounded transition-colors">
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {notifications.length === 0 && (
                                    <tr><td colSpan={5} className="p-8 text-center text-gray-400 text-sm">No hay notificaciones activas.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'homepage' && ( <div className="flex flex-col h-full"> <div className="bg-gray-100 border-b border-gray-200 p-4 flex flex-col md:flex-row items-center gap-4 shrink-0"> <div className="flex items-center gap-2 text-gray-600"> <Monitor size={18} /> <span className="text-xs font-bold uppercase tracking-widest">Página a Editar:</span> </div> <div className="flex items-center gap-4 flex-grow"> <select value={layoutCategory} onChange={(e) => { setLayoutCategory(e.target.value); setLayoutSubCategory(''); }} className="bg-white border border-gray-300 text-sm font-bold rounded-lg p-2.5 outline-none focus:border-black shadow-sm" > <option value="home">Portada Principal</option> <optgroup label="Categorías"> {navigation.map(n => <option key={n.id} value={n.label}>{stripHtml(n.label)}</option>)} </optgroup> </select> {currentNavCategory && currentNavCategory.subItems.length > 0 && ( <> <ChevronRight size={16} className="text-gray-400" /> <select value={layoutSubCategory} onChange={(e) => setLayoutSubCategory(e.target.value)} className="bg-white border border-gray-300 text-sm font-bold rounded-lg p-2.5 outline-none focus:border-black shadow-sm" > <option value="">(General de {layoutCategory})</option> {currentNavCategory.subItems.map(sub => ( <option key={sub} value={sub}>{sub.startsWith('page:') ? 'Página: ' : ''}{sub.replace('page:', '')}</option> ))} </select> </> )} </div> </div> <div className="flex-grow overflow-hidden"> <AdminHomepageBuilder layout={layouts[getActiveLayoutKey()] || DEFAULT_HOMEPAGE_LAYOUT} articles={articles} navigation={navigation} onChange={(newLayout) => { const key = getActiveLayoutKey(); setLayouts(prev => ({...prev, [key]: newLayout})); }} /> </div> </div> )}
            {activeTab === 'users' && ( <div className="max-w-5xl mx-auto p-6 md:p-8 space-y-6"> <div className="flex items-center justify-between mb-4"> <div className="flex items-center gap-2"> <Shield className="text-news-red" /> <h2 className="text-2xl font-serif font-black uppercase">Gestión de Usuarios</h2> </div> <div className="flex items-center gap-3"> <button onClick={() => setShowBlacklistOnly(!showBlacklistOnly)} className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs font-bold uppercase transition-colors ${showBlacklistOnly ? 'bg-news-red text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`} > <Ban size={14} /> {showBlacklistOnly ? 'Viendo Lista Negra' : 'Ver Lista Negra'} </button> <span className="bg-gray-100 px-3 py-1 rounded text-xs font-bold uppercase text-gray-500">{filteredUsers.length} Usuarios</span> </div> </div> <div className="relative mb-4"> <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} /> <input type="text" placeholder="Buscar usuario por nombre o email..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-lg text-sm focus:border-black outline-none" /> </div> <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden"> <table className="w-full text-left"> <thead className="bg-gray-50 border-b border-gray-200"> <tr> <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Usuario</th> <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Email</th> <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Estado</th> <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Rol Actual</th> <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500 text-right">Acciones</th> </tr> </thead> <tbody className="divide-y divide-gray-100"> {filteredUsers.map(user => ( <tr key={user.id} className="hover:bg-gray-50 transition-colors"> <td className="px-6 py-4 font-bold text-sm"> {user.name} <span className="block text-xs font-normal text-gray-400">@{user.username}</span> </td> <td className="px-6 py-4 text-sm text-gray-600">{user.email}</td> <td className="px-6 py-4"> {user.isBanned ? ( <span className="inline-flex items-center gap-1 bg-red-100 text-red-600 px-2 py-1 rounded text-[10px] font-bold uppercase border border-red-200"><Ban size={10} /> Baneado</span> ) : ( <span className="inline-flex items-center gap-1 bg-green-50 text-green-600 px-2 py-1 rounded text-[10px] font-bold uppercase border border-green-100"><CheckCircle size={10} /> Activo</span> )} </td> <td className="px-6 py-4"> {user.role === 'admin' ? ( <span className="bg-black text-white px-2 py-1 rounded text-[10px] font-bold uppercase">Admin</span> ) : ( <span className="bg-gray-100 text-gray-500 px-2 py-1 rounded text-[10px] font-bold uppercase">Usuario</span> )} </td> <td className="px-6 py-4 text-right"> <div className="flex items-center justify-end gap-2"> {user.email !== 'kad.samy.07@gmail.com' ? ( <> <button onClick={() => toggleUserBan(user.id, !!user.isBanned)} className={`p-2 rounded transition-colors ${user.isBanned ? 'bg-green-100 text-green-600 hover:bg-green-200' : 'bg-gray-100 text-gray-500 hover:bg-news-red hover:text-white'}`} title={user.isBanned ? "Desbanear" : "Banear"} > <Ban size={16} /> </button> <button onClick={() => toggleUserRole(user.id, user.role)} className={`px-3 py-1 rounded text-[10px] font-bold uppercase transition-colors ${user.role === 'admin' ? 'bg-gray-100 hover:bg-gray-200 text-black' : 'bg-news-blue text-white hover:bg-blue-700'}`} > {user.role === 'admin' ? 'Quitar Admin' : 'Hacer Admin'} </button> <button onClick={() => handleDeleteUser(user.id)} className="p-2 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded transition-colors" title="Eliminar Cuenta" > <Trash2 size={16} /> </button> </> ) : ( <span className="text-[10px] font-bold uppercase text-gray-400 italic">Maestro</span> )} </div> </td> </tr> ))} {filteredUsers.length === 0 && ( <tr><td colSpan={5} className="p-8 text-center text-gray-400 text-sm">No se encontraron usuarios.</td></tr> )} </tbody> </table> </div> </div> )}
            {activeTab === 'pages' && ( <> <EditorToolbar /> <div className="max-w-6xl mx-auto h-full grid grid-cols-1 lg:grid-cols-4 gap-8 pb-4 p-6 md:p-8"> <div className="bg-white rounded-lg border border-gray-200 shadow-sm flex flex-col h-[75vh]"> <div className="p-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between"> <h4 className="font-bold uppercase tracking-widest text-xs text-gray-500">Páginas</h4> <button onClick={createPage} className="text-news-red hover:bg-red-50 p-1 rounded"><Plus size={16}/></button> </div> <div className="flex-grow overflow-y-auto"> {pages.map(page => ( <button key={page.id} onClick={() => setSelectedPageId(page.id)} className={`w-full text-left px-4 py-3 text-sm font-bold border-l-4 transition-colors ${selectedPageId === page.id ? 'border-news-red bg-gray-50 text-black' : 'border-transparent text-gray-500 hover:bg-gray-50'}`} > {stripHtml(page.title)} </button> ))} </div> </div> <div className="lg:col-span-3 flex flex-col h-[75vh]"> {selectedPageId ? ( <div className="bg-white rounded-lg border border-gray-200 shadow-sm flex flex-col h-full"> <div className="p-6 border-b border-gray-100 flex items-center justify-between"> <h4 className="font-bold uppercase tracking-widest text-sm flex items-center gap-2 text-black"><Edit2 size={16} /> Editando: {pages.find(p => p.id === selectedPageId)?.slug}</h4> <div className="flex items-center gap-2"> {pages.find(p => p.id === selectedPageId) && ( <button onClick={() => togglePageFooter(pages.find(p => p.id === selectedPageId)!)} className={`text-[10px] font-bold uppercase px-2 py-1 rounded border flex items-center gap-1 transition-colors ${isPageInFooter(pages.find(p => p.id === selectedPageId)!) ? 'bg-green-100 text-green-700 border-green-200' : 'bg-gray-100 text-gray-400 border-gray-200'}`} title={isPageInFooter(pages.find(p => p.id === selectedPageId)!) ? "Ocultar del pie de página" : "Mostrar en pie de página"} > {isPageInFooter(pages.find(p => p.id === selectedPageId)!) ? <Eye size={12}/> : <EyeOff size={12}/>} {isPageInFooter(pages.find(p => p.id === selectedPageId)!) ? 'Visible' : 'Oculto'} </button> )} <button onClick={() => { navigator.clipboard.writeText(`#page-${pages.find(p => p.id === selectedPageId)?.slug}`); alert("Link copiado") }} className="text-[10px] font-bold uppercase text-blue-600 bg-blue-50 px-2 py-1 rounded">Copiar Link</button> <button onClick={deletePage} className="text-[10px] font-bold uppercase text-red-600 bg-red-50 px-2 py-1 rounded">Eliminar</button> </div> </div> <div className="p-6 overflow-y-auto flex-grow space-y-6"> <div className="grid grid-cols-2 gap-4"> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Título de Página (Editable)</label> <RichInput value={pages.find(p => p.id === selectedPageId)?.title || ''} onChange={(val: string) => updatePage(selectedPageId!, 'title', val)} className="w-full bg-white border border-gray-200 p-3 text-sm rounded focus:border-black outline-none font-bold text-lg" placeholder="Título de la página" /> </div> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Slug / Enlace (Solo texto)</label> <input type="text" value={pages.find(p => p.id === selectedPageId)?.slug || ''} onChange={(e) => updatePageSlug(e.target.value)} className="w-full bg-white border border-gray-200 p-3 text-sm rounded focus:border-black outline-none font-mono" placeholder="ej: mision-vision" /> </div> </div> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2 flex items-center gap-2"><Palette size={14} /> Color de Fondo</label> <div className="flex items-center gap-4 bg-gray-50 p-3 rounded border border-gray-200"> <input type="color" value={pages.find(p => p.id === selectedPageId)?.backgroundColor || '#FFFFFF'} onChange={(e) => updatePage(selectedPageId!, 'backgroundColor', e.target.value)} className="w-10 h-10 border-0 p-0 rounded cursor-pointer" /> <div className="flex flex-col"> <span className="text-xs font-mono uppercase">{pages.find(p => p.id === selectedPageId)?.backgroundColor || '#FFFFFF'}</span> <span className="text-[10px] text-gray-400">Clic para cambiar</span> </div> <div className="flex gap-2 ml-auto"> <button onClick={() => updatePage(selectedPageId!, 'backgroundColor', '#FFFFFF')} className="bg-white border border-gray-200 text-[10px] px-2 py-1 rounded hover:bg-gray-100">Blanco</button> <button onClick={() => updatePage(selectedPageId!, 'backgroundColor', '#000000')} className="bg-black text-white border border-black text-[10px] px-2 py-1 rounded hover:bg-gray-800">Negro</button> </div> </div> </div> <div className="flex-grow flex flex-col"> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Contenido (Editable)</label> <RichInput value={pages.find(p => p.id === selectedPageId)?.content || ''} onChange={(val: string) => updatePage(selectedPageId!, 'content', val)} className="w-full bg-white border border-gray-200 p-6 text-sm rounded focus:border-black outline-none min-h-[400px] prose prose-sm max-w-none flex-grow" placeholder="Escribe el contenido aquí..." /> </div> </div> </div> ) : ( <div className="flex flex-col items-center justify-center h-full text-gray-400 border border-dashed border-gray-300 rounded-lg"> <BookOpen size={48} className="mb-4 opacity-20" /> <p className="text-sm font-bold uppercase">Selecciona una página para editar</p> </div> )} </div> </div> </> )}
            {activeTab === 'newsletter' && ( <> <EditorToolbar /> <div className="max-w-6xl mx-auto h-full grid grid-cols-1 lg:grid-cols-3 gap-8 pb-4 p-6 md:p-8"> <div className="bg-white rounded-lg border border-gray-200 shadow-sm flex flex-col h-[75vh]"> <div className="p-6 border-b border-gray-100 flex items-center justify-between"> <h4 className="font-bold uppercase tracking-widest text-sm flex items-center gap-2 text-black"><Users size={16} /> Suscriptores ({subscribers.length})</h4> <button onClick={copyEmails} className="text-[10px] font-bold uppercase tracking-widest text-blue-600 hover:bg-blue-50 px-2 py-1 rounded flex items-center gap-1 transition-colors"><Copy size={12} /> Copiar</button> </div> <div className="flex-grow overflow-y-auto p-2"> {subscribers.length > 0 ? ( <table className="w-full text-left"> <tbody className="divide-y divide-gray-50"> {subscribers.map((sub) => ( <tr key={sub.email} className="hover:bg-gray-50 group"> <td className="px-4 py-3"><div className="text-xs font-mono text-gray-600">{sub.email}</div></td> <td className="px-4 py-3 text-right"> <div className="flex items-center justify-end gap-2"> <span className="text-[10px] text-gray-400 uppercase tracking-wide">{new Date(sub.date).toLocaleDateString()}</span> <button type="button" onClick={(e) => {e.stopPropagation(); removeSubscriber(sub.email);}} className="text-gray-400 hover:text-red-600 p-2 hover:bg-red-50 rounded transition-colors cursor-pointer" title="Eliminar"><Trash2 size={14} /></button> </div> </td> </tr> ))} </tbody> </table> ) : ( <div className="flex flex-col items-center justify-center h-full text-gray-400 p-8 text-center"><Mail size={32} className="mb-2 opacity-20" /><p className="text-sm">Aún no hay suscriptores.</p></div> )} </div> </div> <div className="lg:col-span-2 flex flex-col gap-6 h-[75vh] overflow-y-auto pr-2"> <div className="bg-white rounded-lg border border-gray-200 shadow-sm flex flex-col"> <div className="p-6 border-b border-gray-100"> <h4 className="font-bold uppercase tracking-widest text-sm flex items-center gap-2 text-black"><Send size={16} /> Redactar Campaña (Editor Rico)</h4> </div> <div className="p-6 flex flex-col gap-6"> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Asunto (Editable)</label> <div {...getEditorProps(subjectRef, setCampaignSubject, "Ej: Resumen Semanal...")} /> </div> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Cuerpo del Mensaje (Editable)</label> <div {...getEditorProps(bodyRef, setCampaignBody, "Escribe tu boletín aquí...")} className="w-full bg-white border border-gray-200 p-4 text-sm focus:border-black outline-none rounded min-h-[200px] prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 cursor-text" /> </div> <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded border border-gray-100"> <div> <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Fecha</label> <input type="date" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)} className="w-full bg-white border border-gray-200 p-2 text-sm rounded outline-none focus:border-black" /> </div> <div> <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Hora</label> <input type="time" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)} className="w-full bg-white border border-gray-200 p-2 text-sm rounded outline-none focus:border-black" /> </div> </div> <div className="flex gap-4 pt-2"> <button onClick={handleSendNow} className="flex-1 bg-black text-white px-4 py-3 rounded-lg flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest hover:bg-gray-800 transition-colors shadow-lg"><Send size={16} /> Enviar Ahora</button> <button onClick={handleScheduleCampaign} className="flex-1 bg-white border border-black text-black px-4 py-3 rounded-lg flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest hover:bg-gray-50 transition-colors"><Calendar size={16} /> Programar Envío</button> </div> </div> </div> <div className="bg-white rounded-lg border border-gray-200 shadow-sm flex flex-col"> <div className="p-6 border-b border-gray-100 flex items-center justify-between"> <h4 className="font-bold uppercase tracking-widest text-sm flex items-center gap-2 text-news-red"><Lock size={16} /> Gestor de Carrusel (Contenido Exclusivo)</h4> <button type="button" onClick={addCarouselSlide} className="text-[10px] font-bold uppercase flex items-center gap-1 bg-black text-white px-3 py-1.5 rounded hover:bg-gray-800"><Plus size={12}/> Añadir Diapositiva</button> </div> <div className="p-6 space-y-4"> {newsletter.carouselItems && newsletter.carouselItems.map((item, index) => ( <div key={item.id} className="bg-gray-50 p-4 rounded border border-gray-200 flex flex-col md:flex-row gap-4 items-start relative group"> <div className="w-full md:w-1/4"> <label className="block text-[9px] font-bold uppercase text-gray-400 mb-1">Imagen URL</label> <input type="text" value={item.image} onChange={(e) => updateCarouselSlide(item.id, 'image', e.target.value)} className="w-full bg-white border border-gray-200 p-2 text-xs rounded outline-none focus:border-black mb-2" /> <div className="aspect-video bg-gray-200 rounded overflow-hidden"> <img src={item.image} alt="" className="w-full h-full object-cover" /> </div> </div> <div className="w-full md:w-3/4 space-y-3"> <div> <label className="block text-[9px] font-bold uppercase text-gray-400 mb-1">Titular (Rich Text)</label> <RichInput value={item.headline} onChange={(val: string) => updateCarouselSlide(item.id, 'headline', val)} className="w-full bg-white border border-gray-200 p-2 text-sm font-serif font-black" /> </div> <div> <label className="block text-[9px] font-bold uppercase text-gray-400 mb-1">Etiqueta</label> <input type="text" value={item.tag} onChange={(e) => updateCarouselSlide(item.id, 'tag', e.target.value)} className="w-full bg-white border border-gray-200 p-2 text-xs font-bold uppercase rounded outline-none focus:border-black" /> </div> </div> <button type="button" onClick={() => removeCarouselSlide(item.id)} className="absolute top-2 right-2 p-1.5 bg-white text-gray-400 hover:text-red-500 rounded shadow-sm border border-gray-200 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={14} /></button> </div> ))} {(!newsletter.carouselItems || newsletter.carouselItems.length === 0) && ( <div className="text-center py-8 border border-dashed border-gray-300 rounded text-gray-400 text-xs uppercase">No hay diapositivas en el carrusel.</div> )} </div> </div> <div className="bg-white rounded-lg border border-gray-200 shadow-sm flex flex-col flex-grow"> <div className="p-6 border-b border-gray-100"> <h4 className="font-bold uppercase tracking-widest text-sm flex items-center gap-2 text-black"><Clock size={16} /> Campañas Programadas ({scheduledCampaigns.filter(c => c.status === 'pending').length})</h4> </div> <div className="p-2 flex-grow overflow-y-auto max-h-[300px]"> {scheduledCampaigns.length === 0 ? (<div className="p-8 text-center text-gray-400 text-sm">No hay campañas programadas.</div>) : ( <table className="w-full text-left"> <tbody className="divide-y divide-gray-50"> {scheduledCampaigns.map(campaign => ( <tr key={campaign.id} className={`hover:bg-gray-50 ${campaign.status === 'sent' ? 'opacity-50' : ''}`}> <td className="px-4 py-3"> <div className="text-sm font-bold">{campaign.subject}</div> <div className="text-[10px] text-gray-400 uppercase tracking-wide mt-1">{new Date(campaign.scheduledAt).toLocaleString()}</div> </td> <td className="px-4 py-3 text-right"> {campaign.status === 'sent' ? (<span className="text-[10px] font-bold uppercase bg-green-100 text-green-600 px-2 py-1 rounded">Enviado</span>) : ( <div className="flex items-center justify-end gap-2"> <button onClick={() => executeScheduledCampaign(campaign)} className="bg-news-red text-white text-[10px] font-bold uppercase px-3 py-1.5 rounded hover:bg-red-700 flex items-center gap-1" title="Ejecutar"><Play size={10} /> Ejecutar</button> <button onClick={() => deleteScheduledCampaign(campaign.id)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={14} /></button> </div> )} </td> </tr> ))} </tbody> </table> )} </div> </div> </div> </div> </> )}
            {activeTab === 'design' && ( <div className="max-w-4xl mx-auto pb-4 p-6 md:p-8"> <form id="design-form" onSubmit={(e) => {e.preventDefault(); handleSaveSettings(e);}} className="space-y-8"> <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm flex items-center justify-between"> <div className="flex items-center gap-3"> <div className="p-3 bg-gray-100 rounded-full"><Palette size={20}/></div> <div> <h3 className="font-bold uppercase tracking-widest text-sm">Personalización Visual</h3> <p className="text-xs text-gray-500">Define la identidad de tu marca.</p> </div> </div> <button type="button" onClick={handleResetDesign} className="text-xs font-bold uppercase text-red-500 hover:bg-red-50 px-3 py-2 rounded flex items-center gap-2"><RotateCcw size={14}/> Resetear Diseño</button> </div> <div className="grid grid-cols-1 md:grid-cols-2 gap-8"> <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm space-y-6"> <h4 className="font-bold uppercase tracking-widest text-xs text-gray-400 border-b border-gray-100 pb-2">Colores Principales</h4> <div> <label className="block text-xs font-bold uppercase mb-2">Color de Acento (Rojo)</label> <div className="flex items-center gap-3"> <input type="color" value={design.accentColor} onChange={(e) => setDesign({...design, accentColor: e.target.value})} className="h-10 w-10 p-0 border-0 rounded cursor-pointer" /> <input type="text" value={design.accentColor} onChange={(e) => setDesign({...design, accentColor: e.target.value})} className="border p-2 rounded text-xs font-mono uppercase" /> </div> </div> <div> <label className="block text-xs font-bold uppercase mb-2">Color de Cabecera (Negro)</label> <div className="flex items-center gap-3"> <input type="color" value={design.headerColor} onChange={(e) => setDesign({...design, headerColor: e.target.value})} className="h-10 w-10 p-0 border-0 rounded cursor-pointer" /> <input type="text" value={design.headerColor} onChange={(e) => setDesign({...design, headerColor: e.target.value})} className="border p-2 rounded text-xs font-mono uppercase" /> </div> </div> <div> <label className="block text-xs font-bold uppercase mb-2">Color de Fondo General</label> <div className="flex items-center gap-3"> <input type="color" value={design.backgroundColor} onChange={(e) => setDesign({...design, backgroundColor: e.target.value})} className="h-10 w-10 p-0 border-0 rounded cursor-pointer" /> <input type="text" value={design.backgroundColor} onChange={(e) => setDesign({...design, backgroundColor: e.target.value})} className="border p-2 rounded text-xs font-mono uppercase" /> </div> </div> </div> <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm space-y-6"> <h4 className="font-bold uppercase tracking-widest text-xs text-gray-400 border-b border-gray-100 pb-2">Tipografía</h4> <div> <label className="block text-xs font-bold uppercase mb-2">Fuente de Titulares</label> <select value={design.fontHead} onChange={(e) => setDesign({...design, fontHead: e.target.value})} className="w-full border p-2 rounded text-sm bg-white"> <option value="Rajdhani, sans-serif">Rajdhani (NEXA Original)</option> <option value="Exo 2, sans-serif">Exo 2 (Futurista)</option> <option value="Oswald, sans-serif">Oswald (Compacta)</option> <option value="Playfair Display, serif">Playfair Display (Elegante)</option> <option value="Inter, sans-serif">Inter (Moderna)</option> <option value="Roboto, sans-serif">Roboto (Clásica)</option> </select> </div> <div> <label className="block text-xs font-bold uppercase mb-2">Fuente de Cuerpo</label> <select value={design.fontBody} onChange={(e) => setDesign({...design, fontBody: e.target.value})} className="w-full border p-2 rounded text-sm bg-white"> <option value="Rajdhani, sans-serif">Rajdhani (Tecnológica)</option> <option value="Inter, sans-serif">Inter (Limpia)</option> <option value="Lora, serif">Lora (Lectura)</option> <option value="Merriweather, serif">Merriweather (Periodística)</option> <option value="Open Sans, sans-serif">Open Sans (Estándar)</option> </select> </div> <div className="grid grid-cols-2 gap-4"> <div> <label className="block text-xs font-bold uppercase mb-2">Peso Titular</label> <select value={design.headlineWeight || '900'} onChange={(e) => setDesign({...design, headlineWeight: e.target.value})} className="w-full border p-2 rounded text-sm bg-white"> <option value="400">Regular (400)</option> <option value="700">Bold (700)</option> <option value="900">Black (900)</option> </select> </div> <div> <label className="block text-xs font-bold uppercase mb-2">Estilo Titular</label> <select value={design.headlineStyle || 'italic'} onChange={(e) => setDesign({...design, headlineStyle: e.target.value})} className="w-full border p-2 rounded text-sm bg-white"> <option value="normal">Normal</option> <option value="italic">Italic</option> </select> </div> </div> </div> <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm space-y-6 md:col-span-2"> <h4 className="font-bold uppercase tracking-widest text-xs text-gray-400 border-b border-gray-100 pb-2">Formas y Tamaños</h4> <div className="grid grid-cols-1 md:grid-cols-2 gap-8"> <div> <label className="block text-xs font-bold uppercase mb-2">Bordes Redondeados</label> <div className="flex gap-4"> {['0px', '4px', '8px', '16px'].map(r => ( <button key={r} type="button" onClick={() => setDesign({...design, borderRadius: r})} className={`w-12 h-12 border-2 flex items-center justify-center text-xs ${design.borderRadius === r ? 'border-news-red bg-red-50 text-news-red font-bold' : 'border-gray-200 hover:border-gray-400'}`} style={{ borderRadius: r }} > {r} </button> ))} </div> </div> <div> <label className="block text-xs font-bold uppercase mb-2">Tamaño Base Fuente</label> <input type="range" min="14" max="20" step="1" value={parseInt(design.baseFontSize)} onChange={(e) => setDesign({...design, baseFontSize: `${e.target.value}px`})} className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-black" /> <div className="text-right text-xs font-mono mt-1">{design.baseFontSize}</div> </div> </div> </div> </div> </form> </div> )}
            {activeTab === 'settings' && ( <> <EditorToolbar /> <div className="max-w-4xl mx-auto pb-4 p-6 md:p-8"> <form id="settings-form" onSubmit={handleSaveSettings} className="space-y-8"> <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm"> <h4 className="font-bold uppercase tracking-widest text-sm mb-6 flex items-center gap-2 text-black border-b border-gray-100 pb-2"><Globe size={16} /> Identidad del Sitio</h4> <div className="grid grid-cols-1 md:grid-cols-2 gap-6"> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Nombre de la Web (Editable)</label> <div {...getEditorProps(siteNameRef, setSiteName, "Ej: NEXA")} /> </div> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Slogan (Editable)</label> <div {...getEditorProps(taglineRef, setTagline, "Ej: FUTURE SPORTS")} /> </div> <div className="md:col-span-2"> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Texto de Edición (Editable)</label> <div {...getEditorProps(editionTextRef, setEditionText, "Ej: EDICIÓN CENTRAL")} /> </div> </div> </div> <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm"> <h4 className="font-bold uppercase tracking-widest text-sm mb-6 flex items-center gap-2 text-black border-b border-gray-100 pb-2"><Calendar size={16} /> Fechas y Créditos</h4> <div className="grid grid-cols-1 gap-6"> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Fecha en Cabecera (Editable)</label> <div {...getEditorProps(headerDateRef, setHeaderDateOverride, "Déjalo vacío para fecha automática")} /> </div> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Texto Copyright (Editable)</label> <div {...getEditorProps(copyrightRef, setCopyrightText, "© {year} NEXA MEDIA...")} /> </div> </div> </div> <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm"> <h4 className="font-bold uppercase tracking-widest text-sm mb-6 flex items-center gap-2 text-black border-b border-gray-100 pb-2"><Cookie size={16} /> Configuración de Cookies y Privacidad</h4> <div className="grid grid-cols-1 gap-6"> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Título del Banner (Editable)</label> <div {...getEditorProps(ckTitleRef, (val) => setCookies(prev => ({...prev, title: val})), "Tu privacidad importa")} /> </div> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Mensaje Principal (Editable)</label> <div {...getEditorProps(ckDescRef, (val) => setCookies(prev => ({...prev, description: val})), "Descripción de cookies...")} className="w-full bg-white border border-gray-200 p-3 text-sm rounded focus:border-black outline-none min-h-[80px]" /> </div> <div className="border-t border-gray-100 pt-4 mt-2"> <label className="block text-xs font-bold uppercase tracking-widest text-news-red mb-4">Sección "Estrictamente Necesarias"</label> <div className="grid grid-cols-1 gap-4"> <div> <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Título de la Sección</label> <RichInput value={cookies.essentialTitle} onChange={(val: string) => setCookies({...cookies, essentialTitle: val})} className="w-full bg-white border border-gray-200 p-3 text-sm rounded focus:border-black outline-none" /> </div> <div> <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Descripción de la Sección</label> <RichInput value={cookies.essentialDescription} onChange={(val: string) => setCookies({...cookies, essentialDescription: val})} className="w-full bg-white border border-gray-200 p-3 text-sm rounded focus:border-black outline-none" /> </div> <div> <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Lista Detallada de Cookies (HTML)</label> <RichInput value={cookies.essentialDetails} onChange={(val: string) => setCookies({...cookies, essentialDetails: val})} className="w-full bg-white border border-gray-200 p-3 text-sm rounded focus:border-black outline-none min-h-[120px]" /> </div> </div> </div> <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-4 border-t border-gray-100"> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Texto Privacidad</label> <RichInput value={cookies.privacyLinkText} onChange={(val: string) => setCookies({...cookies, privacyLinkText: val})} className="w-full bg-white border border-gray-200 p-3 text-sm rounded focus:border-black outline-none" /> </div> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Texto Aceptar</label> <RichInput value={cookies.acceptButtonText} onChange={(val: string) => setCookies({...cookies, acceptButtonText: val})} className="w-full bg-white border border-gray-200 p-3 text-sm rounded focus:border-black outline-none" /> </div> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Texto Configurar</label> <RichInput value={cookies.settingsButtonText} onChange={(val: string) => setCookies({...cookies, settingsButtonText: val})} className="w-full bg-white border border-gray-200 p-3 text-sm rounded focus:border-black outline-none" /> </div> <div> <label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Texto Rechazar</label> <RichInput value={cookies.rejectButtonText} onChange={(val: string) => setCookies({...cookies, rejectButtonText: val})} className="w-full bg-white border border-gray-200 p-3 text-sm rounded focus:border-black outline-none" /> </div> </div> </div> </div> <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm"> <h4 className="font-bold uppercase tracking-widest text-sm mb-6 flex items-center gap-2 text-black border-b border-gray-100 pb-2"><Menu size={16} /> Estructura de Navegación</h4> <div className="space-y-4"> {navigation.map((item) => ( <div key={item.id} className="border border-gray-200 rounded-lg overflow-hidden"> <div className="bg-gray-50 p-4 flex items-center justify-between"> {editingCatId === item.id ? ( <div className="flex items-center gap-2 flex-grow mr-4"> <RichInput autoFocus value={tempCatName} onChange={(val: string) => setTempCatName(val)} className="bg-white border border-black p-1 text-sm font-bold uppercase w-full" onKeyDown={(e: React.KeyboardEvent) => { if(e.key === 'Enter') { e.preventDefault(); saveCategory(); } }} /> <button type="button" onClick={saveCategory} className="bg-black text-white p-1 rounded"><Check size={14}/></button> </div> ) : ( <button type="button" onClick={() => setExpandedCat(expandedCat === item.id ? null : item.id)} className="flex items-center gap-3 font-bold uppercase text-sm"> {expandedCat === item.id ? <ChevronDown size={16}/> : <ChevronRight size={16}/>} <span dangerouslySetInnerHTML={{ __html: item.label }}></span> </button> )} <div className="flex items-center gap-1"> {editingCatId !== item.id && <button type="button" onClick={() => startEditCategory(item)} className="text-gray-400 hover:text-blue-500 p-2"><Edit2 size={16} /></button>} <button type="button" onClick={() => removeCategory(item.id)} className="text-gray-400 hover:text-red-500 p-2"><Trash2 size={16} /></button> </div> </div> {expandedCat === item.id && ( <div className="p-4 bg-white border-t border-gray-200"> <div className="flex flex-wrap gap-2 mb-4"> {item.subItems.map((sub, index) => ( <span key={`${item.id}-${index}`} className="bg-gray-100 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2 border border-gray-200"> {editingSubItem?.catId === item.id && editingSubItem?.oldName === sub ? ( <div className="flex items-center gap-1"> <RichInput autoFocus value={tempSubItemName} onChange={(val: string) => setTempSubItemName(val)} className="bg-white border border-black px-1 w-24 outline-none" onKeyDown={(e: React.KeyboardEvent) => { if(e.key === 'Enter') { e.preventDefault(); saveSubItem(); }}} /> <button type="button" onClick={saveSubItem} className="text-green-600"><Check size={12}/></button> </div> ) : ( <> <span dangerouslySetInnerHTML={{ __html: sub.startsWith('page:') ? pages.find(p => p.slug === sub.replace('page:',''))?.title || sub : sub }}></span> <div className="flex gap-1 ml-1 pl-1 border-l border-gray-300"> <button type="button" onClick={() => startEditSubItem(item.id, sub)} className="hover:text-blue-500"><Edit2 size={10} /></button> <button type="button" onClick={() => removeSubItem(item.id, sub)} className="hover:text-red-500"><X size={12} /></button> </div> </> )} </span> ))} </div> <div className="flex gap-2"> <div className="flex-grow flex gap-2"> <RichInput placeholder="Nuevo subtema..." value={newSubItemText[item.id] || ''} onChange={(val: string) => setNewSubItemText({...newSubItemText, [item.id]: val})} className="flex-grow bg-gray-50 border border-gray-200 px-3 py-2 text-sm outline-none focus:border-black rounded" onKeyDown={(e: React.KeyboardEvent) => { if(e.key === 'Enter') { e.preventDefault(); addSubItem(item.id); } }} /> <select onChange={(e) => addPageSubItem(item.id, e.target.value)} className="bg-gray-50 border border-gray-200 rounded text-xs px-2 outline-none w-32" value="" > <option value="">Insertar Página...</option> {pages.map(p => <option key={p.id} value={p.slug}>{stripHtml(p.title)}</option>)} </select> <button type="button" onClick={() => { const name = prompt("Nombre Nueva Página:"); if(name) { const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-'); const newP:StaticPage = {id: `page-${Date.now()}`, slug: slug, title: name, content:''}; setPages(prev => [...prev, newP]); addPageSubItem(item.id, slug); }}} className="bg-green-100 text-green-700 px-3 py-1 rounded text-[10px] font-bold uppercase hover:bg-green-200">[+ Pág]</button> </div> <button type="button" onClick={() => addSubItem(item.id)} className="bg-black text-white px-4 py-2 text-xs font-bold uppercase rounded hover:bg-gray-800">Añadir</button> </div> </div> )} </div> ))} <div className="flex gap-2 mt-6 pt-6 border-t border-gray-100"> <RichInput placeholder="NUEVA CATEGORÍA" value={newCatName} onChange={(val: string) => setNewCatName(val)} className="flex-grow bg-gray-50 border border-gray-200 p-3 text-sm font-bold uppercase outline-none focus:border-black rounded" onKeyDown={(e: React.KeyboardEvent) => { if(e.key === 'Enter') { e.preventDefault(); addCategory(); } }} /> <div className="flex gap-2 items-center"> <button type="button" onClick={() => { const name = prompt("Nombre Nueva Página:"); if(name) { const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-'); const newP:StaticPage = {id: `page-${Date.now()}`, slug: slug, title: name, content:''}; setPages(prev => [...prev, newP]); const newNav: NavItem = {id: name, label: name, subItems: [`page:${slug}`]}; setNavigation(prev => [...prev, newNav]); } }} className="bg-green-100 text-green-700 px-3 py-1 rounded text-[10px] font-bold uppercase hover:bg-green-200">[+ Crear Página como Categoría]</button> <button type="button" onClick={addCategory} className="bg-news-red text-white px-6 py-3 rounded text-xs font-bold uppercase hover:bg-red-700 flex items-center gap-2"><Plus size={16} /> Crear</button> </div> </div> </div> </div> <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm"> <h4 className="font-bold uppercase tracking-widest text-sm mb-6 flex items-center gap-2 text-black border-b border-gray-100 pb-2"><LinkIcon size={16} /> Gestor de Pie de Página</h4> <div className="space-y-2 mb-4"> {footerLinks.map(link => ( <div key={link.id} className="flex items-center gap-2 bg-gray-50 p-2 rounded border border-gray-100"> {editingFooterId === link.id ? ( <> <RichInput value={tempFooterLabel} onChange={(val: string) => setTempFooterLabel(val)} className="flex-grow bg-white border border-black p-1 text-sm font-bold" onKeyDown={(e: React.KeyboardEvent) => { if(e.key === 'Enter') { e.preventDefault(); saveFooter(); } }} /> <input type="text" value={tempFooterUrl} onChange={(e) => setTempFooterUrl(e.target.value)} className="w-1/3 bg-white border border-black p-1 text-xs" onKeyDown={(e) => { if(e.key === 'Enter') { e.preventDefault(); saveFooter(); } }} /> <button type="button" onClick={saveFooter} className="text-green-600 p-1"><Check size={16}/></button> </> ) : ( <> <span className="flex-grow text-sm font-bold" dangerouslySetInnerHTML={{ __html: link.label }}></span> <span className="text-xs text-gray-400 truncate max-w-[150px]">{link.url}</span> <div className="flex items-center gap-1"> <button type="button" onClick={() => startEditFooter(link)} className="text-gray-400 hover:text-blue-500 p-1"><Edit2 size={14} /></button> <button type="button" onClick={() => removeFooterLink(link.id)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={14} /></button> </div> </> )} </div> ))} </div> <div className="flex gap-2 items-end"> <div className="flex-grow"><label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">Texto (Rich)</label><RichInput value={newFooterLinkName} onChange={(val: string) => setNewFooterLinkName(val)} className="w-full bg-gray-50 border border-gray-200 p-2 text-sm rounded outline-none focus:border-black" placeholder="Ej: Aviso Legal" /></div> <div className="flex-grow"><label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">URL</label><input type="text" value={newFooterLinkUrl} onChange={e => setNewFooterLinkUrl(e.target.value)} className="w-full bg-gray-50 border border-gray-200 p-2 text-sm rounded outline-none focus:border-black" placeholder="#" /></div> <div className="w-32"><label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">O Página...</label> <select onChange={addPageFooterLink} className="w-full bg-gray-50 border border-gray-200 p-2 text-xs rounded outline-none h-[38px]" value="" > <option value="">Insertar...</option> {pages.map(p => <option key={p.id} value={p.slug}>{stripHtml(p.title)}</option>)} </select> </div> <button type="button" onClick={addFooterLink} className="bg-black text-white px-4 py-2 h-[38px] rounded hover:bg-gray-800"><Plus size={16} /></button> </div> </div> <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm"> <h4 className="font-bold uppercase tracking-widest text-sm mb-6 flex items-center gap-2 text-black border-b border-gray-100 pb-2"><Bell size={16} /> Ticker de Noticias</h4> <div className="flex items-center justify-between mb-6"> <span className="text-sm font-medium text-gray-600">Activar barra "Última Hora"</span> <button type="button" onClick={() => setBreakingEnabled(!breakingEnabled)} className={`w-12 h-6 rounded-full transition-colors relative ${breakingEnabled ? 'bg-news-red' : 'bg-gray-300'}`}><div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${breakingEnabled ? 'left-7' : 'left-1'}`} /></button> </div> {breakingEnabled && (<div className="animate-fade-in"><label className="block text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Mensaje</label><input type="text" value={breakingText} onChange={e => setBreakingText(e.target.value)} className="w-full bg-gray-50 border border-gray-200 p-4 text-sm font-bold uppercase focus:border-black outline-none rounded" /></div>)} </div> </form> </div> </> )} </div> {(activeTab === 'settings' || activeTab === 'design' || activeTab === 'newsletter' || activeTab === 'pages' || activeTab === 'homepage') && ( <div className="bg-white border-t border-gray-200 p-4 flex items-center justify-end gap-4 shrink-0 z-50"> {configSaved && <span className="text-green-600 text-xs font-bold uppercase tracking-widest flex items-center gap-1 animate-fade-in"><Check size={14} /> Guardado</span>} <button type="submit" form={activeTab === 'design' ? "design-form" : "settings-form"} onClick={activeTab === 'newsletter' || activeTab === 'pages' || activeTab === 'homepage' ? handleSaveSettings : undefined} className="bg-black text-white px-8 py-3 rounded-lg flex items-center gap-2 text-xs font-bold uppercase tracking-widest hover:bg-gray-800 transition-colors shadow-lg"><Save size={16} /> Guardar Todo</button> </div> )} </div> </div> </div> ); }; export default AdminDashboard;