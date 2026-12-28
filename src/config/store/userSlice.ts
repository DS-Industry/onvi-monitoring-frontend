import { create, StateCreator } from 'zustand';
import { persist, devtools } from 'zustand/middleware';
export interface User {
  id: number;
  userRoleId: number;
  name: string;
  surname: string;
  middlename?: string;
  birthday?: Date;
  phone?: string;
  email: string;
  gender: string;
  /** @deprecated ONVIONE-256 — ignored; ownership via userRoleId */
  position?: string;
  status: string;
  avatar?: string;
  country: string;
  countryCode: number;
  timezone: number;
  receiveNotifications: number;
  createdAt: Date;
  updatedAt: Date;
  organizations?: { id: number; name: string }[];
  organizationId?: number;
}

interface UserState {
  user: User | null;
  setUser: (user: { user: User }) => void;
  clearUserData: () => void;
}

/**
 * The API returns the password hash and refresh token id along with the
 * profile. Nothing in the UI needs them, and localStorage is readable by any
 * script on the page, so they must never get into the store.
 */
function withoutSecrets<T extends object | null | undefined>(user: T): T {
  if (!user) return user;
  const safeUser = { ...user } as T & Record<string, unknown>;
  delete safeUser.password;
  delete safeUser.refreshTokenId;
  return safeUser;
}

// Define a state creator that applies both devtools and persist middleware
const createUserStore: StateCreator<UserState> = set => ({
  user: null,
  setUser: user =>
    set(() => ({
      user: withoutSecrets(user.user),
    })),
  clearUserData: () => set(() => ({ user: null })),
});

// Create the store with both middlewares
const useUserStore = create<UserState>()(
  devtools(
    persist(createUserStore, {
      name: 'user-storage', // name of the item in the storage (must be unique)
      // v1: drops the secrets saved by earlier versions of the app.
      version: 1,
      migrate: persisted => {
        const state = persisted as UserState;
        return { ...state, user: withoutSecrets(state.user) };
      },
    }),
    { name: 'UserStore' }
  )
);

// Subscribe to state changes (optional)
useUserStore.subscribe(() => {});

// Export the store
export default useUserStore;
