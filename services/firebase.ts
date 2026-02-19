import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// ⚠️ CONFIGURACIÓN PROFESIONAL ⚠️
// 1. Ve a console.firebase.google.com
// 2. Crea un proyecto nuevo.
// 3. Pega aquí tus credenciales.

const firebaseConfig = {
  apiKey: "TU_API_KEY_REAL_AQUI", // Sustituir al publicar
  authDomain: "tu-proyecto.firebaseapp.com",
  projectId: "tu-proyecto",
  storageBucket: "tu-proyecto.appspot.com",
  messagingSenderId: "000000000",
  appId: "1:00000000:web:00000000"
};

// Singleton Pattern para evitar reinicializaciones
let app;
let auth;
let db;
let storage;

try {
    if (!getApps().length) {
        // Solo inicializar si la apiKey es válida (no el placeholder)
        if (firebaseConfig.apiKey !== "TU_API_KEY_REAL_AQUI") {
            app = initializeApp(firebaseConfig);
        } else {
            // Modo Local/Dev sin Firebase
            throw new Error("Firebase keys not set");
        }
    } else {
        app = getApp();
    }

    if (app) {
        auth = getAuth(app);
        db = getFirestore(app);
        storage = getStorage(app);
    }
} catch (e) {
    console.warn("⚠️ MODO LOCAL ACTIVADO: Firebase no configurado. Usando localStorage.");
}

export { auth, db, storage };
