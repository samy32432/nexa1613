
import { User } from '../types';
import { GoogleAuthProvider, signInWithPopup, OAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth, db } from './firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';

// Simulating a backend database with LocalStorage (FALLBACK)
const STORAGE_KEY_USERS = 'nexa_users_db';
const STORAGE_KEY_SESSION = 'nexa_current_user_session';

// Helper to hash passwords (SHA-256) - Only used for LocalStorage fallback
async function hashPassword(password: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

function getUsersLocal(): User[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_USERS);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveUsersLocal(users: User[]) {
  localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
}

export const authService = {
  
  async register(name: string, username: string, email: string, password: string, acceptsNotifications: boolean = false): Promise<{ success: boolean; message?: string; user?: User }> {
    
    // FALLBACK LOCAL 
    const users = getUsersLocal();
    if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      return { success: false, message: 'El correo electrónico ya está registrado.' };
    }
    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return { success: false, message: 'El nombre de usuario ya está en uso.' };
    }

    const passwordHash = await hashPassword(password);
    const role = email.toLowerCase() === 'kad.samy.07@gmail.com' ? 'admin' : 'user';
    const newUser: User = {
      id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      username,
      name,
      email,
      passwordHash,
      joinedDate: new Date().toISOString(),
      role: role,
      isBanned: false,
      acceptsNotifications
    };
    users.push(newUser);
    saveUsersLocal(users);
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(newUser));
    return { success: true, user: newUser };
  },

  async login(email: string, password: string): Promise<{ success: boolean; message?: string; user?: User }> {
    // FALLBACK LOCAL
    const users = getUsersLocal();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) return { success: false, message: 'Usuario no encontrado.' };
    
    const passwordHash = await hashPassword(password);
    if (user.passwordHash !== passwordHash) return { success: false, message: 'Contraseña incorrecta.' };
    
    if (user.isBanned) {
        return { success: false, message: 'Esta cuenta ha sido suspendida.' };
    }

    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(user));
    return { success: true, user };
  },

  async loginWithProvider(providerName: 'google' | 'microsoft' | 'apple'): Promise<{ success: boolean; user?: User; message?: string }> {
      // Fallback Simulación
      return this.simulateSocialLogin(providerName);
  },

  async simulateSocialLogin(provider: 'google' | 'microsoft' | 'apple'): Promise<{ success: boolean; user?: User; message?: string }> {
      await new Promise(resolve => setTimeout(resolve, 1500));
      const users = getUsersLocal();
      const mockEmail = `user.${provider}@example.com`;
      let user = users.find(u => u.email === mockEmail);

      if (!user) {
          let baseUsername = `user_${provider}`;
          let username = baseUsername;
          let i = 1;
          while(users.some(u => u.username === username)) {
              username = `${baseUsername}${i++}`;
          }

          user = {
              id: `social_${provider}_${Date.now()}`,
              username,
              name: `${provider.charAt(0).toUpperCase() + provider.slice(1)} User`,
              email: mockEmail,
              passwordHash: 'social_login',
              joinedDate: new Date().toISOString(),
              role: 'user',
              isBanned: false,
              acceptsNotifications: true // Social logins default to true or ask later
          };
          users.push(user);
          saveUsersLocal(users);
      }

      if (user.isBanned) {
          return { success: false, message: 'Esta cuenta ha sido suspendida.' };
      }

      localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(user));
      return { success: true, user };
  },

  async updateProfile(userId: string, data: { name?: string, username?: string }): Promise<{ success: boolean; message?: string; user?: User }> {
      const users = getUsersLocal();
      const index = users.findIndex(u => u.id === userId);
      
      if (index === -1) return { success: false, message: 'Usuario no encontrado.' };
      
      const currentUser = users[index];
      let updatedUser = { ...currentUser };
      let changesMade = false;

      // Update Name
      if (data.name && data.name !== currentUser.name) {
          updatedUser.name = data.name;
          changesMade = true;
      }

      // Update Username (with checks)
      if (data.username && data.username !== currentUser.username) {
          // 1. Uniqueness Check
          if (users.some(u => u.id !== userId && u.username.toLowerCase() === data.username!.toLowerCase())) {
              return { success: false, message: 'El nombre de usuario ya está ocupado.' };
          }

          // 2. 30-Day Check
          if (currentUser.lastUsernameChange) {
              const lastChange = new Date(currentUser.lastUsernameChange).getTime();
              const now = Date.now();
              const diffDays = (now - lastChange) / (1000 * 60 * 60 * 24);
              if (diffDays < 30) {
                  const daysRemaining = Math.ceil(30 - diffDays);
                  return { success: false, message: `Debes esperar ${daysRemaining} días para cambiar tu usuario de nuevo.` };
              }
          }

          updatedUser.username = data.username;
          updatedUser.lastUsernameChange = new Date().toISOString();
          changesMade = true;
      }

      if (changesMade) {
          users[index] = updatedUser;
          saveUsersLocal(users);
          // Update Session if it's the current user
          const sessionUser = this.getCurrentUser();
          if (sessionUser && sessionUser.id === userId) {
              localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(updatedUser));
          }
          return { success: true, message: 'Perfil actualizado correctamente.', user: updatedUser };
      }

      return { success: true, user: currentUser }; // No changes needed
  },

  logout() {
    localStorage.removeItem(STORAGE_KEY_SESSION);
  },

  getCurrentUser(): User | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SESSION);
      if (!stored) return null;
      const user = JSON.parse(stored);
      
      // Refresh user data from DB to check for bans in real-time
      const users = getUsersLocal();
      const freshUser = users.find(u => u.id === user.id);
      
      return freshUser || user;
    } catch {
      return null;
    }
  },

  getUserById(userId: string): User | undefined {
      const users = getUsersLocal();
      return users.find(u => u.id === userId);
  },

  getAllUsers(): User[] {
      return getUsersLocal();
  },

  updateUserRole(userId: string, newRole: 'admin' | 'user'): boolean {
      const users = getUsersLocal();
      const idx = users.findIndex(u => u.id === userId);
      if (idx !== -1) {
          if (users[idx].email === 'kad.samy.07@gmail.com' && newRole === 'user') return false;
          users[idx].role = newRole;
          saveUsersLocal(users);
          return true;
      }
      return false;
  },

  toggleUserBan(userId: string, isBanned: boolean): boolean {
      const users = getUsersLocal();
      const idx = users.findIndex(u => u.id === userId);
      if (idx !== -1) {
          if (users[idx].role === 'admin' && isBanned) return false; // Cannot ban admins easily to prevent lockouts
          users[idx].isBanned = isBanned;
          saveUsersLocal(users);
          return true;
      }
      return false;
  },

  deleteUser(userId: string): boolean {
      const users = getUsersLocal();
      const idx = users.findIndex(u => u.id === userId);
      if (idx !== -1) {
          if (users[idx].email === 'kad.samy.07@gmail.com') return false;
          users.splice(idx, 1);
          saveUsersLocal(users);
          return true;
      }
      return false;
  },
};
