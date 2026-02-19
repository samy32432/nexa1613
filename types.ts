

export interface NewsArticle {
  id: string;
  headline: string;
  headlineConfig?: {
    color: string;
    scale: number; // 1 to 3
    align: 'left' | 'center' | 'right';
  };
  content: string;
  imageUrl?: string;
  videoUrl?: string; // NEW: Support for video cover
  category: string; // Changed from Enum to string for dynamic support
  subCategory?: string;
  timestamp: Date;
  isFeatured?: boolean;
  featuredOrder?: number; // Deprecated in favor of Layout Config, but kept for compatibility
  scheduledFor?: Date;
  contentWidth?: 'normal' | 'wide';
  layoutMode?: 'card' | 'flat'; // 'card' (Sheet/Shadow) or 'flat' (Seamless/White)
  layoutAlignment?: 'center' | 'left'; // NEW: 'center' (Blog style) or 'left' (Newspaper/Marca style with right sidebar)
  backgroundColor?: string; // NEW: Article specific background color
  promotion?: { // NEW: Internal Ads System
    enabled: boolean;
    type: 'popup' | 'footer'; // Popup (Corner) or Footer (Sticky Bottom)
    label?: string; // e.g. "Te puede interesar", "Relacionado"
  };
  sideBlocks?: SideBlock[]; // NEW: Support for ads/side content
  badge?: { // NEW: Corner Badge
    text: string;
    color: 'red' | 'blue' | 'black' | 'gold' | 'green';
  };
}

export interface SideBlock {
  id: string;
  position: 'left' | 'right' | 'bottom';
  layout?: 'square' | 'vertical' | 'news_card' | 'wide_banner' | 'leaderboard';
  title: string;
  subtitle?: string;
  imageUrl?: string;
  linkUrl?: string;
  backgroundColor?: string;
  textColor?: string;
}

// Deprecated but kept for type compatibility in some helpers if needed, 
// though we are moving to dynamic strings.
export enum NewsCategory {
  FUTBOL = 'Fútbol',
  BALONCESTO = 'Baloncesto',
  MOTOR = 'Motor',
  TENIS = 'Tenis',
  GENERAL = 'Polideportivo'
}

export interface Comment {
  id: string;
  articleId: string;
  author: string;
  text: string;
  timestamp: Date;
  isBot?: boolean;
  userId?: string; // Optional link to registered user
  likes: number;
  likedBy: string[]; // Array of user IDs or session IDs who liked it
  parentId: string | null; // ID of the comment this is a reply to
}

export interface NavItem {
  id: string;
  label: string;
  subItems: string[];
}

export interface FooterLink {
  id: string;
  label: string;
  url: string;
}

export interface StaticPage {
  id: string;
  slug: string; // e.g., 'terms', 'privacy'
  title: string;
  content: string; // HTML content
  backgroundColor?: string; // NEW: Page specific background color
}

export interface CarouselItem {
  id: string;
  headline: string;
  image: string;
  tag: string;
}

export interface NewsletterConfig {
  title: string;
  subtitle: string;
  description: string;
  placeholder: string;
  buttonText: string;
  carouselItems: CarouselItem[];
  // Success View Configuration
  successTitle?: string;
  successMessage?: string;
  socialLinks?: {
    tiktok?: string;
    instagram?: string;
    youtube?: string;
  };
}

export interface CookieConfig {
  title: string;
  description: string;
  privacyLinkText: string;
  acceptButtonText: string;
  settingsButtonText: string;
  rejectButtonText?: string;
  // Modal Essential Section Config
  essentialTitle?: string;
  essentialDescription?: string;
  essentialDetails?: string; // HTML content for the list
}

export interface DesignConfig {
  accentColor: string;
  headerColor: string;
  backgroundColor: string;
  fontHead: string;
  fontBody: string;
  borderRadius: string; // '0px', '4px', '8px', '999px'
  baseFontSize: string; // '14px', '16px', '18px'
  headlineWeight: string; // '400', '700', '900'
  headlineStyle: string; // 'normal', 'italic'
}

// --- HOMEPAGE BUILDER TYPES ---
export type SectionType = 'hero_classic' | 'hero_modern' | 'carousel' | 'grid_3' | 'list_compact' | 'banner';

export interface HomepageSection {
  id: string;
  type: SectionType;
  title?: string; // For grids or lists (e.g. "Últimas Noticias")
  articleIds: string[]; // Manual selection of articles
  settings?: {
    autoFill?: boolean; // If true, fills with recent news automatically
    count?: number; // How many articles to show if autoFill
    categoryFilter?: string;
    subCategoryFilter?: string;
    backgroundColor?: string; // NEW: Infinite color support (hex string)
    invertLayout?: boolean; // NEW: Swaps Image/Text position (Right/Left) - GLOBAL (Hero Modern)
    invertedSlots?: number[]; // NEW: Specific indices to invert (for Lists)
  };
}

export interface SiteConfig {
  siteName: string;
  tagline: string;
  editionText: string;
  headerDateOverride: string;
  copyrightText: string;
  breakingNews: {
    enabled: boolean;
    text: string;
  };
  navigation: NavItem[];
  footerLinks: FooterLink[];
  pages: StaticPage[];
  newsletter: NewsletterConfig;
  cookies: CookieConfig;
  design?: DesignConfig;
  layouts: Record<string, HomepageSection[]>; // NEW: Stores layout for each page
  homepageLayout?: HomepageSection[]; // DEPRECATED: For migration.
  configVersion?: number; // Para forzar reseteos
}

export interface Subscriber {
  email: string;
  date: string;
}

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  passwordHash: string; // Never store plain text
  joinedDate: string;
  role: 'admin' | 'user';
  lastUsernameChange?: string; // ISO Date String to track 30-day limit
  isBanned?: boolean; // New property for moderation
  acceptsNotifications?: boolean; // NEW: Opt-in for system notifications
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  imageUrl?: string;
  type: 'toast' | 'card'; // Toast (corner) or Card (modal center)
  target: 'all' | 'subscribers'; // All visitors or only logged-in with opt-in
  active: boolean;
  createdAt: string;
  scheduledFor?: string; // NEW: ISO Date String for scheduling
  showOnEntry?: boolean; // NEW: Priority flag
}