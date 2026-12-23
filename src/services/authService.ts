import { User, Role } from '../types';

const AUTH_STORAGE_KEYS = {
  USERS: 'prematharu_auth_users_v2',
  SESSION: 'prematharu_auth_session',
  REMEMBER_ME: 'prematharu_auth_remember_me'
};

export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + '_prematharu_secure_salt_2026');
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

interface StoredUserRecord extends User {
  passwordHash: string;
}

// Pre-seeded evaluation accounts for Sri Sathya Sai Prema Tharu
const INITIAL_DEMO_PASSWORD = 'PremaTharu@2026';

const DEFAULT_USERS: StoredUserRecord[] = [
  {
    id: 'usr-admin-01',
    name: 'Dr. Sai Prakash Rao',
    email: 'admin@prematharu.org',
    role: 'admin',
    phone: '+91 94481 23456',
    organization: 'Sri Sathya Sai Central Trust',
    department: 'Plant Care & Sensors',
    joinedDate: '2023-01-15',
    passwordHash: '' // Calculated at runtime initialization
  },
  {
    id: 'usr-manager-02',
    name: 'Anand Vardhan Sharma',
    email: 'manager@prematharu.org',
    role: 'manager',
    phone: '+91 97722 88441',
    organization: 'Sri Sathya Sai Prema Tharu',
    department: 'Plant Care & Watering',
    joinedDate: '2023-04-10',
    passwordHash: ''
  },
  {
    id: 'usr-worker-03',
    name: 'Kavitha Narayanan',
    email: 'worker@prematharu.org',
    role: 'worker',
    phone: '+91 98862 76543',
    organization: 'Sri Sathya Sai Prema Tharu',
    department: 'Daily Plant Care & Sensors',
    joinedDate: '2023-06-20',
    passwordHash: ''
  }
];

class AuthService {
  private memoryOtpStore: Map<string, { otp: string; expires: number }> = new Map();
  private initialized: boolean = false;

  constructor() {
    this.ensureInitialized();
  }

  private async ensureInitialized() {
    if (this.initialized) return;

    try {
      const defaultHash = await hashPassword(INITIAL_DEMO_PASSWORD);
      const existing = localStorage.getItem(AUTH_STORAGE_KEYS.USERS);

      if (!existing) {
        const seeded = DEFAULT_USERS.map((u) => ({
          ...u,
          passwordHash: defaultHash
        }));
        localStorage.setItem(AUTH_STORAGE_KEYS.USERS, JSON.stringify(seeded));
      } else {
        // Ensure default seeded accounts have valid password hashes
        const users: StoredUserRecord[] = JSON.parse(existing);
        let hasUpdate = false;
        DEFAULT_USERS.forEach((def) => {
          const match = users.find((u) => u.email.toLowerCase() === def.email.toLowerCase());
          if (!match) {
            users.push({ ...def, passwordHash: defaultHash });
            hasUpdate = true;
          } else if (!match.passwordHash) {
            match.passwordHash = defaultHash;
            hasUpdate = true;
          }
        });
        if (hasUpdate) {
          localStorage.setItem(AUTH_STORAGE_KEYS.USERS, JSON.stringify(users));
        }
      }
      this.initialized = true;
    } catch (e) {
      console.warn('Auth initialization fallback:', e);
      this.initialized = true;
    }
  }

  private getUsers(): StoredUserRecord[] {
    const raw = localStorage.getItem(AUTH_STORAGE_KEYS.USERS);
    if (!raw) return DEFAULT_USERS;
    try {
      return JSON.parse(raw);
    } catch {
      return DEFAULT_USERS;
    }
  }

  public async login(
    email: string,
    pass: string,
    rememberMe: boolean = false
  ): Promise<{ success: boolean; user?: User; error?: string }> {
    await this.ensureInitialized();

    const normalizedEmail = email.trim().toLowerCase();
    const users = this.getUsers();
    const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!user) {
      return {
        success: false,
        error: 'No account found with this email. Please check or create a new account.'
      };
    }

    const hashedInput = await hashPassword(pass);
    if (user.passwordHash !== hashedInput) {
      return {
        success: false,
        error: 'Wrong password. Please try again or click Forgot Password.'
      };
    }

    // Save session
    const safeUser: User = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      organization: user.organization || 'Sri Sathya Sai Prema Tharu Mission',
      department: user.department,
      joinedDate: user.joinedDate
    };

    const sessionPayload = JSON.stringify(safeUser);
    if (rememberMe) {
      localStorage.setItem(AUTH_STORAGE_KEYS.SESSION, sessionPayload);
      localStorage.setItem(AUTH_STORAGE_KEYS.REMEMBER_ME, 'true');
    } else {
      sessionStorage.setItem(AUTH_STORAGE_KEYS.SESSION, sessionPayload);
      localStorage.removeItem(AUTH_STORAGE_KEYS.REMEMBER_ME);
    }

    return { success: true, user: safeUser };
  }

  public async register(data: {
    name: string;
    email: string;
    phone: string;
    organization: string;
    role: Role;
    password: string;
  }): Promise<{ success: boolean; user?: User; error?: string }> {
    await this.ensureInitialized();

    const normalizedEmail = data.email.trim().toLowerCase();
    const users = this.getUsers();

    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return {
        success: false,
        error: 'An account with this email already exists. Please sign in instead.'
      };
    }

    const hashedPassword = await hashPassword(data.password);
    const newUser: StoredUserRecord = {
      id: `usr-${Date.now()}`,
      name: data.name.trim(),
      email: normalizedEmail,
      phone: data.phone.trim(),
      organization: data.organization.trim() || 'Sri Sathya Sai Prema Tharu',
      role: data.role,
      department:
        data.role === 'admin'
          ? 'Plant Care & Sensors'
          : data.role === 'manager'
          ? 'Plant Care & Watering'
          : 'Daily Plant Care',
      joinedDate: new Date().toISOString().split('T')[0],
      passwordHash: hashedPassword
    };

    users.push(newUser);
    localStorage.setItem(AUTH_STORAGE_KEYS.USERS, JSON.stringify(users));

    // Automatically establish session
    const safeUser: User = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      phone: newUser.phone,
      organization: newUser.organization,
      department: newUser.department,
      joinedDate: newUser.joinedDate
    };

    localStorage.setItem(AUTH_STORAGE_KEYS.SESSION, JSON.stringify(safeUser));

    return { success: true, user: safeUser };
  }

  public async requestPasswordReset(
    email: string
  ): Promise<{ success: boolean; otp?: string; error?: string }> {
    await this.ensureInitialized();
    const normalizedEmail = email.trim().toLowerCase();
    const users = this.getUsers();
    const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!user) {
      return {
        success: false,
        error: 'No account found with this email.'
      };
    }

    // Generate secure 6-digit verification code
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    this.memoryOtpStore.set(normalizedEmail, {
      otp,
      expires: Date.now() + 10 * 60 * 1000 // 10 minutes
    });

    return {
      success: true,
      otp
    };
  }

  public async resetPassword(
    email: string,
    otp: string,
    newPass: string
  ): Promise<{ success: boolean; error?: string }> {
    await this.ensureInitialized();
    const normalizedEmail = email.trim().toLowerCase();
    const record = this.memoryOtpStore.get(normalizedEmail);

    if (!record) {
      return {
        success: false,
        error: 'Please ask for a new 6-number code first.'
      };
    }

    if (Date.now() > record.expires) {
      this.memoryOtpStore.delete(normalizedEmail);
      return {
        success: false,
        error: 'Your code expired. Please ask for a new code.'
      };
    }

    if (record.otp !== otp.trim()) {
      return {
        success: false,
        error: 'That 6-number code is not right. Please check and try again.'
      };
    }

    const users = this.getUsers();
    const targetIdx = users.findIndex((u) => u.email.toLowerCase() === normalizedEmail);
    if (targetIdx === -1) {
      return { success: false, error: 'Account not found.' };
    }

    const newHashed = await hashPassword(newPass);
    users[targetIdx].passwordHash = newHashed;
    localStorage.setItem(AUTH_STORAGE_KEYS.USERS, JSON.stringify(users));
    this.memoryOtpStore.delete(normalizedEmail);

    return { success: true };
  }

  public getCurrentSession(): User | null {
    const rawLocal = localStorage.getItem(AUTH_STORAGE_KEYS.SESSION);
    if (rawLocal) {
      try {
        return JSON.parse(rawLocal);
      } catch {
        localStorage.removeItem(AUTH_STORAGE_KEYS.SESSION);
      }
    }

    const rawSession = sessionStorage.getItem(AUTH_STORAGE_KEYS.SESSION);
    if (rawSession) {
      try {
        return JSON.parse(rawSession);
      } catch {
        sessionStorage.removeItem(AUTH_STORAGE_KEYS.SESSION);
      }
    }

    return null;
  }

  public setExternalSession(user: User): void {
    localStorage.setItem(AUTH_STORAGE_KEYS.SESSION, JSON.stringify(user));
    localStorage.setItem(AUTH_STORAGE_KEYS.REMEMBER_ME, 'true');
  }

  public logout(): void {
    localStorage.removeItem(AUTH_STORAGE_KEYS.SESSION);
    sessionStorage.removeItem(AUTH_STORAGE_KEYS.SESSION);
    localStorage.removeItem(AUTH_STORAGE_KEYS.REMEMBER_ME);
  }

  public isAuthenticated(): boolean {
    return this.getCurrentSession() !== null;
  }
}

export const authService = new AuthService();
