
import { NewsArticle, NewsCategory } from '../types';

// DATOS INICIALES ESTÁTICOS
// Se mostrarán solo si no hay noticias publicadas manualmente.

export const INITIAL_NEWS: NewsArticle[] = [
  {
    id: 'seed-001',
    category: NewsCategory.FUTBOL,
    headline: "Bienvenido a NEXA: El nuevo estándar del periodismo deportivo",
    content: "NEXA Sports nace con una misión clara: devolver la profundidad y el análisis al periodismo deportivo. En una era de titulares rápidos y contenido efímero, apostamos por la pausa, el detalle y la narrativa.\n\nNuestra redacción está comprometida con la verdad y la estética. Cubrimos las grandes ligas mundiales con un enfoque premium, destacando no solo el resultado, sino la historia detrás de cada atleta y cada partido.\n\nUtilice el editor manual para comenzar a publicar sus propias crónicas. Esta plataforma está diseñada para que su contenido brille con luz propia, con un diseño que prioriza la legibilidad y el impacto visual.",
    imageUrl: "https://images.unsplash.com/photo-1504450758481-7338eba7524a?q=80&w=2069&auto=format&fit=crop",
    timestamp: new Date(),
    isFeatured: true
  }
];
