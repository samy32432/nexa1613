
import { db } from './firebase';
import { collection, getDocs, doc, setDoc, deleteDoc, getDoc, updateDoc } from 'firebase/firestore';
import { NewsArticle, SiteConfig, User, Subscriber, SystemNotification } from '../types';
import { INITIAL_NEWS } from './initialData';
import { DEFAULT_SITE_CONFIG } from './constants';

// Nombres de colecciones en Firestore
const COLLECTIONS = {
    ARTICLES: 'articles',
    CONFIG: 'site_config',
    USERS: 'users',
    SUBSCRIBERS: 'subscribers',
    NOTIFICATIONS: 'notifications' // NEW
};

export const dbService = {
    
    // --- ARTÍCULOS ---
    async getArticles(): Promise<NewsArticle[]> {
        if (db) {
            try {
                const querySnapshot = await getDocs(collection(db, COLLECTIONS.ARTICLES));
                const articles: NewsArticle[] = [];
                querySnapshot.forEach((doc) => {
                    const data = doc.data();
                    articles.push({
                        ...data,
                        id: doc.id,
                        timestamp: data.timestamp ? new Date(data.timestamp.seconds * 1000) : new Date(),
                        scheduledFor: data.scheduledFor ? new Date(data.scheduledFor.seconds * 1000) : undefined
                    } as NewsArticle);
                });
                return articles.length > 0 ? articles : INITIAL_NEWS;
            } catch (error) {
                console.error("Error fetching from Firebase:", error);
                return this.getLocalArticles();
            }
        }
        return this.getLocalArticles();
    },

    async saveArticle(article: NewsArticle): Promise<void> {
        if (db) {
            try {
                await setDoc(doc(db, COLLECTIONS.ARTICLES, article.id), article);
            } catch (e) {
                console.error("Error saving to cloud:", e);
            }
        }
        // Siempre guardamos en local como backup y para respuesta instantánea
        this.saveLocalArticle(article);
    },

    async deleteArticle(id: string): Promise<void> {
        if (db) {
            try {
                await deleteDoc(doc(db, COLLECTIONS.ARTICLES, id));
            } catch (e) {
                console.error("Error deleting from cloud:", e);
            }
        }
        this.deleteLocalArticle(id);
    },

    // --- CONFIGURACIÓN DEL SITIO ---
    async getSiteConfig(): Promise<SiteConfig> {
        if (db) {
            try {
                const docRef = doc(db, COLLECTIONS.CONFIG, 'main_settings');
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    return docSnap.data() as SiteConfig;
                }
            } catch (e) {
                console.warn("Config not found in cloud, using local.");
            }
        }
        return this.getLocalConfig();
    },

    async saveSiteConfig(config: SiteConfig): Promise<void> {
        if (db) {
            try {
                await setDoc(doc(db, COLLECTIONS.CONFIG, 'main_settings'), config);
            } catch (e) {
                console.error("Error saving config to cloud", e);
            }
        }
        this.saveLocalConfig(config);
    },

    // --- NOTIFICACIONES (New) ---
    async getActiveNotifications(): Promise<SystemNotification[]> {
        const notifs = this.getLocalNotifications();
        const now = new Date();
        
        // Filtrar: Debe estar activa Y (si tiene fecha programada, debe haber pasado ya)
        return notifs.filter(n => {
            if (!n.active) return false;
            if (n.scheduledFor) {
                const scheduled = new Date(n.scheduledFor);
                if (scheduled > now) return false;
            }
            return true;
        });
    },

    async createNotification(notification: SystemNotification): Promise<void> {
        const notifs = this.getLocalNotifications();
        notifs.push(notification);
        localStorage.setItem('nexa_notifications', JSON.stringify(notifs));
        
        // DISPARAR EVENTO INSTANTÁNEO
        window.dispatchEvent(new Event('nexa-notification-update'));
    },

    async deleteNotification(id: string): Promise<SystemNotification[]> {
        // Devuelve la lista actualizada para actualizar el estado local UI inmediatamente
        const notifs = this.getLocalNotifications();
        const updated = notifs.filter(n => n.id !== id);
        localStorage.setItem('nexa_notifications', JSON.stringify(updated));
        
        // DISPARAR EVENTO INSTANTÁNEO
        window.dispatchEvent(new Event('nexa-notification-update'));
        return updated;
    },

    getLocalNotifications(): SystemNotification[] {
        try {
            const saved = localStorage.getItem('nexa_notifications');
            if (saved) return JSON.parse(saved);
        } catch(e) {}
        return [];
    },

    // --- LOCAL STORAGE FALLBACKS (Misma lógica que tenías antes) ---
    
    getLocalArticles(): NewsArticle[] {
        try {
            const saved = localStorage.getItem('nexa_news_data');
            if (saved) {
                const parsed = JSON.parse(saved);
                return parsed.map((a: any) => ({
                    ...a,
                    timestamp: new Date(a.timestamp),
                    scheduledFor: a.scheduledFor ? new Date(a.scheduledFor) : undefined
                }));
            }
        } catch (e) {}
        return INITIAL_NEWS;
    },

    saveLocalArticle(article: NewsArticle) {
        const articles = this.getLocalArticles();
        const existingIndex = articles.findIndex(a => a.id === article.id);
        let newArticles;
        if (existingIndex >= 0) {
            newArticles = articles.map((a, i) => i === existingIndex ? article : a);
        } else {
            newArticles = [article, ...articles];
        }
        localStorage.setItem('nexa_news_data', JSON.stringify(newArticles));
    },

    deleteLocalArticle(id: string) {
        const articles = this.getLocalArticles();
        const newArticles = articles.filter(a => a.id !== id);
        localStorage.setItem('nexa_news_data', JSON.stringify(newArticles));
    },

    getLocalConfig(): SiteConfig {
        try {
            const saved = localStorage.getItem('nexa_site_config');
            if (saved) return JSON.parse(saved);
        } catch (e) {}
        return DEFAULT_SITE_CONFIG; 
    },

    saveLocalConfig(config: SiteConfig) {
        localStorage.setItem('nexa_site_config', JSON.stringify(config));
    }
};
