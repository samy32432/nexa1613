










import { NavItem, FooterLink, NewsletterConfig, DesignConfig, StaticPage, CookieConfig, SiteConfig, HomepageSection } from '../types';

export const CONFIG_VERSION = 1;

export const DEFAULT_DESIGN_CONFIG: DesignConfig = {
  accentColor: '#FF3D00', // Original NEXA Red
  headerColor: '#0A0A0A', // Original Black
  backgroundColor: '#F0F2F5', // Original Light Gray
  fontHead: 'Exo 2, sans-serif', // Original Futuristic Font
  fontBody: 'Rajdhani, sans-serif', // Original Tech Font
  borderRadius: '0px', // Original Square look
  baseFontSize: '16px',
  headlineWeight: '900', // Black weight
  headlineStyle: 'italic' // Italic style
};

export const DEFAULT_NAVIGATION: NavItem[] = [
  { 
    id: 'Fútbol', 
    label: 'Fútbol', 
    subItems: ['LaLiga EA Sports', 'Premier League', 'Champions League', 'Selecciones', 'Mundial', 'Femenino'] 
  },
  { 
    id: 'Baloncesto', 
    label: 'Baloncesto', 
    subItems: ['NBA', 'Euroliga', 'ACB', 'Mundial FIBA', 'WNBA'] 
  },
  { 
    id: 'Motor', 
    label: 'Motor', 
    subItems: ['Fórmula 1', 'MotoGP', 'WRC', 'Dakar', 'IndyCar'] 
  },
  { 
    id: 'Tenis', 
    label: 'Tenis', 
    subItems: ['ATP', 'WTA', 'Grand Slams', 'Copa Davis', 'Padel'] 
  },
  { 
    id: 'Polideportivo', 
    label: 'Polideportivo', 
    subItems: ['UFC', 'NFL', 'Ciclismo', 'Atletismo', 'Boxeo', 'JJOO'] 
  }
];

// START EMPTY as requested
export const DEFAULT_HOMEPAGE_LAYOUT: HomepageSection[] = [];

export const DEFAULT_PAGES: StaticPage[] = [
  {
    id: 'redaccion',
    slug: 'redaccion',
    title: 'Redacción y Equipo',
    content: `
      <h2>Nuestro Equipo</h2>
      <p>NEXA Sports está formado por un grupo multidisciplinar de periodistas, analistas de datos y ex-deportistas comprometidos con la excelencia informativa.</p>
      
      <h3>Dirección</h3>
      <ul>
        <li><strong>Director General:</strong> Carlos M. Vega</li>
        <li><strong>Redactora Jefe:</strong> Elena S. Tovar</li>
      </ul>

      <h3>Secciones</h3>
      <p>Contamos con corresponsales en las principales capitales deportivas del mundo: Londres, Madrid, Milán, Nueva York y Buenos Aires.</p>
      
      <h3>Misión</h3>
      <p>Devolver al periodismo deportivo la profundidad que merece, alejándonos del clickbait y centrándonos en el análisis táctico, humano y financiero del deporte.</p>
    `
  },
  {
    id: 'terms',
    slug: 'terms',
    title: 'Términos de Uso',
    content: `
      <h2>1. Aceptación</h2>
      <p>El acceso y uso de este portal implica la aceptación de estas condiciones.</p>

      <h2>2. Propiedad Intelectual</h2>
      <p>Todos los contenidos (textos, imágenes, vídeos, diseño) son propiedad de NEXA MEDIA o de sus licenciantes. Queda prohibida su reproducción sin autorización expresa.</p>

      <h2>3. Responsabilidad</h2>
      <p>NEXA no se hace responsable de las opiniones vertidas por los usuarios en la sección de comentarios, aunque se reserva el derecho de moderar contenidos ofensivos.</p>
    `
  },
  {
    id: 'privacy',
    slug: 'privacy',
    title: 'Política de Privacidad',
    content: `
      <h2>Protección de Datos</h2>
      <p>En NEXA MEDIA nos tomamos muy en serio tu privacidad. Cumplimos estrictamente con el RGPD y las normativas vigentes.</p>

      <h3>Datos que recogemos</h3>
      <ul>
        <li>Correo electrónico (solo si te suscribes a la newsletter).</li>
        <li>Datos de navegación anónimos para estadísticas.</li>
      </ul>

      <h3>Tus Derechos</h3>
      <p>Puedes ejercer tus derechos de acceso, rectificación y supresión enviando un correo a privacidad@nexa-sports.com.</p>
    `
  },
  {
    id: 'ads',
    slug: 'ads',
    title: 'Publicidad y Patrocinios',
    content: `
      <h2>Anúnciate en NEXA</h2>
      <p>Conecta con una audiencia apasionada, joven y exigente. Ofrecemos formatos publicitarios no intrusivos y branded content de alta calidad.</p>

      <h3>Formatos Disponibles</h3>
      <ul>
        <li>Banners Premium (Cabecera y Lateral)</li>
        <li>Artículos Patrocinados</li>
        <li>Menciones en Newsletter</li>
        <li>Patrocinio de Secciones Específicas</li>
      </ul>

      <p>Solicita nuestro Media Kit escribiendo a publicidad@nexa-sports.com</p>
    `
  },
  {
    id: 'contact',
    slug: 'contact',
    title: 'Contacto',
    content: `
      <h2>¿Tienes una historia?</h2>
      <p>Si tienes información relevante o quieres enviar una nota de prensa, contáctanos.</p>

      <h3>Vías de contacto</h3>
      <p><strong>General:</strong> kad.samy.07@gmail.com<br>
      <strong>Redacción:</strong> kad.samy.07@gmail.com<br>
      <strong>Soporte Técnico:</strong> kad.samy.07@gmail.com</p>

      <h3>Dirección Postal</h3>
      <p>NEXA MEDIA HQ<br>
      Avenida de la Innovación, 42<br>
      28050, Madrid, España</p>
    `
  }
];

export const DEFAULT_FOOTER_LINKS: FooterLink[] = [
  { id: '1', label: 'Redacción', url: '#page-redaccion' },
  { id: '2', label: 'Términos de Uso', url: '#page-terms' },
  { id: '3', label: 'Política de Privacidad', url: '#page-privacy' },
  { id: '4', label: 'Publicidad', url: '#page-ads' },
  { id: '5', label: 'Contacto', url: '#page-contact' }
];

export const DEFAULT_NEWSLETTER_CONFIG: NewsletterConfig = {
  title: 'No leas las noticias.',
  subtitle: 'Adelántate a ellas.',
  description: 'Únete a la comunidad de élite. Recibe análisis tácticos, rumores de mercado verificados y crónicas exclusivas antes que nadie.',
  placeholder: 'Tu correo electrónico...',
  buttonText: 'Suscribirse',
  successTitle: 'Bienvenido al <span class="text-news-red">Club Insider</span>',
  successMessage: 'Esto es lo que recibirás pronto en tu correo',
  socialLinks: {
      tiktok: 'https://tiktok.com',
      instagram: 'https://instagram.com',
      youtube: 'https://youtube.com'
  },
  carouselItems: [
    {
        id: '1',
        headline: "SCOUTING REPORT: La próxima joya de Brasil",
        image: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=1000&auto=format&fit=crop",
        tag: "Informe Confidencial"
    },
    {
        id: '2',
        headline: "F1 2026: Los diseños filtrados del nuevo reglamento",
        image: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?q=80&w=1000&auto=format&fit=crop",
        tag: "Tecnología"
    },
    {
        id: '3',
        headline: "NBA Trade Alert: El movimiento que cambiará el Este",
        image: "https://images.unsplash.com/photo-1546519638-68e109498ee2?q=80&w=1000&auto=format&fit=crop",
        tag: "Rumores Verificados"
    }
  ]
};

export const DEFAULT_COOKIE_CONFIG: CookieConfig = {
  title: 'Tu privacidad importa',
  description: 'Utilizamos cookies para mejorar tu experiencia. Puedes aceptar todas o configurar tus preferencias detalladas.',
  privacyLinkText: 'Política de Privacidad',
  acceptButtonText: 'Aceptar',
  settingsButtonText: 'Configurar',
  rejectButtonText: 'Solo necesarias',
  essentialTitle: 'Estrictamente Necesarias',
  essentialDescription: 'Necesarias para que la web funcione (login, seguridad, guardar estas preferencias). No se pueden desactivar.',
  essentialDetails: `
    <ul class="space-y-2">
        <li class="text-xs text-gray-600 flex items-start gap-2">
            <div class="mt-1 w-1.5 h-1.5 bg-gray-400 rounded-full shrink-0"></div>
            <span><strong>nexa_current_user_session:</strong> Mantiene tu sesión iniciada de forma segura.</span>
        </li>
        <li class="text-xs text-gray-600 flex items-start gap-2">
            <div class="mt-1 w-1.5 h-1.5 bg-gray-400 rounded-full shrink-0"></div>
            <span><strong>nexa_cookie_prefs:</strong> Guarda tus preferencias de privacidad para no volverte a preguntar.</span>
        </li>
        <li class="text-xs text-gray-600 flex items-start gap-2">
            <div class="mt-1 w-1.5 h-1.5 bg-gray-400 rounded-full shrink-0"></div>
            <span><strong>nexa_site_config:</strong> Almacena la configuración visual para cargar la web más rápido.</span>
        </li>
    </ul>
  `
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  siteName: 'NEXA',
  tagline: 'Future Sports',
  editionText: 'EDICIÓN CENTRAL',
  headerDateOverride: '',
  copyrightText: '© {year} NEXA MEDIA. ALL RIGHTS RESERVED.',
  breakingNews: {
    enabled: false,
    text: ''
  },
  navigation: DEFAULT_NAVIGATION,
  footerLinks: DEFAULT_FOOTER_LINKS,
  newsletter: DEFAULT_NEWSLETTER_CONFIG,
  cookies: DEFAULT_COOKIE_CONFIG,
  design: DEFAULT_DESIGN_CONFIG,
  layouts: {
    'home': DEFAULT_HOMEPAGE_LAYOUT
  },
  pages: DEFAULT_PAGES,
  configVersion: CONFIG_VERSION
};

// Helper to keep compatibility if needed, though App.tsx now uses SiteConfig
export const SUB_MENUS: Record<string, string[]> = {};
DEFAULT_NAVIGATION.forEach(item => {
  SUB_MENUS[item.label] = item.subItems;
});