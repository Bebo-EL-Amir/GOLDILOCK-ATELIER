/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

// These accounts used to be seeded automatically. They are no longer created;
// the list is kept only so existing browsers can purge them from localStorage.
const LEGACY_DEFAULT_EMAILS = [
  'artist.pro@workspace.com',
  'sarah.connor@artspace.com',
  'karim.zaki@artspace.com',
  'elena.rostova@artspace.com',
];

const USERS_STORAGE_KEY = 'artspace_all_registered_users';

const normalizeEmail = (email) => (email || '').toLowerCase().trim();

const isLegacyDefaultEmail = (email) =>
  LEGACY_DEFAULT_EMAILS.includes(normalizeEmail(email));

const clearStoredSession = () => {
  localStorage.removeItem('user_email');
  localStorage.removeItem('user_name');
  sessionStorage.removeItem('user_email');
  sessionStorage.removeItem('user_name');
};

// Load only the accounts that were actually registered on this device.
// Any legacy default accounts found in old localStorage data are removed.
const getInitialUsers = () => {
  try {
    const stored = localStorage.getItem(USERS_STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];

    if (Array.isArray(parsed)) {
      const registeredUsers = parsed.filter(
        (u) => u && u.email && !isLegacyDefaultEmail(u.email)
      );
      if (registeredUsers.length !== parsed.length) {
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(registeredUsers));
      }
      return registeredUsers;
    }
  } catch (err) {
    console.error('Error loading registered users:', err);
  }

  // No registered users yet — start empty, with no demo accounts
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([]));
  } catch (err) {
    console.error('Failed to initialize the users list:', err);
  }
  return [];
};

export function AuthProvider({ children }) {
  const [allUsers, setAllUsers] = useState(getInitialUsers);

  const [user, setUser] = useState(() => {
    try {
      const email = localStorage.getItem('user_email') || sessionStorage.getItem('user_email');
      if (!email) return null;

      // A previously seeded demo account is no longer valid
      if (isLegacyDefaultEmail(email)) {
        clearStoredSession();
        return null;
      }

      const usersList = getInitialUsers();
      const existingUser = usersList.find((u) => u.email.toLowerCase() === email.toLowerCase());

      if (existingUser) {
        return { ...existingUser, isLoggedIn: true };
      }

      // Only accounts created on this device may stay signed in
      clearStoredSession();
      return null;
    } catch {
      return null;
    }
  });

  // Save users list helper
  const saveUsersList = useCallback((updatedList) => {
    setAllUsers(updatedList);
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(updatedList));
    } catch (err) {
      console.error('Failed to save users list:', err);
    }
  }, []);

  // Register a new user and add them to platform users list
  const registerUser = useCallback((fullName, email, role = 'Creative Artist') => {
    const formattedEmail = (email || '').toLowerCase().trim();
    const formattedName = (fullName || formattedEmail.split('@')[0]).trim();

    const currentUsers = getInitialUsers();
    const existingIndex = currentUsers.findIndex((u) => u.email.toLowerCase() === formattedEmail);

    const newUserObj = {
      id: formattedEmail,
      email: formattedEmail,
      name: formattedName,
      role: role || 'Creative Artist',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(formattedEmail)}`,
      online: true,
    };

    let updatedList;
    if (existingIndex >= 0) {
      updatedList = [...currentUsers];
      updatedList[existingIndex] = { ...updatedList[existingIndex], ...newUserObj };
    } else {
      updatedList = [...currentUsers, newUserObj];
    }

    saveUsersList(updatedList);
    return newUserObj;
  }, [saveUsersList]);

  // Change one of the signed-in user's images (data URL from an upload).
  // Persists to the registered users list so every page sees the new photo.
  const updateUserPhoto = useCallback(
    (email, field, value) => {
      const target = normalizeEmail(email);
      if (!target || !field) return null;

      const current = getInitialUsers();
      const idx = current.findIndex(
        (u) => normalizeEmail(u.email) === target
      );
      if (idx === -1) return null;

      const updated = [...current];
      updated[idx] = { ...updated[idx], [field]: value };
      saveUsersList(updated);
      setUser((prev) =>
        prev && normalizeEmail(prev.email) === target
          ? { ...prev, [field]: value }
          : prev
      );
      return updated[idx];
    },
    [saveUsersList]
  );

  const updateUserAvatar = useCallback(
    (email, avatar) => updateUserPhoto(email, 'avatar', avatar),
    [updateUserPhoto]
  );

  const updateUserCover = useCallback(
    (email, cover) => updateUserPhoto(email, 'cover', cover),
    [updateUserPhoto]
  );

  const updateUserProfile = useCallback(
    (email, fields) => {
      const target = normalizeEmail(email);
      if (!target || !fields || typeof fields !== 'object') return null;

      const current = getInitialUsers();
      const idx = current.findIndex((u) => normalizeEmail(u.email) === target);
      if (idx === -1) return null;

      const updated = [...current];
      updated[idx] = { ...updated[idx], ...fields };
      saveUsersList(updated);
      setUser((prev) =>
        prev && normalizeEmail(prev.email) === target
          ? { ...prev, ...fields }
          : prev
      );
      return updated[idx];
    },
    [saveUsersList]
  );

  // Login handler
  const login = useCallback((email, rememberMe = true, customName = null) => {
    const formattedEmail = (email || '').toLowerCase().trim();
    const currentUsers = getInitialUsers();
    let matchedUser = currentUsers.find((u) => u.email.toLowerCase() === formattedEmail);

    if (!matchedUser) {
      const storedName = localStorage.getItem('user_name') || sessionStorage.getItem('user_name');
      const name = customName || storedName || formattedEmail.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      matchedUser = registerUser(name, formattedEmail);
    }

    if (rememberMe) {
      localStorage.setItem('user_email', formattedEmail);
      localStorage.setItem('user_name', matchedUser.name);
      sessionStorage.removeItem('user_email');
      sessionStorage.removeItem('user_name');
    } else {
      sessionStorage.setItem('user_email', formattedEmail);
      sessionStorage.setItem('user_name', matchedUser.name);
      localStorage.removeItem('user_email');
      localStorage.removeItem('user_name');
    }

    const userData = {
      ...matchedUser,
      isLoggedIn: true,
    };

    setUser(userData);
    return userData;
  }, [registerUser]);

  // Switch active user directly (ideal for testing real chat between 2 accounts)
  const switchUser = useCallback((targetEmail) => {
    const currentUsers = getInitialUsers();
    const target = currentUsers.find((u) => u.email.toLowerCase() === targetEmail.toLowerCase());
    if (target) {
      login(target.email, true, target.name);
    }
  }, [login]);

  // Logout handler
  const logout = useCallback(() => {
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_name');
    sessionStorage.removeItem('user_email');
    sessionStorage.removeItem('user_name');
    setUser(null);
  }, []);

  // Safety net: a signed-in account that no longer exists in the registered
  // list (for example an old default user) must be signed out.
  useEffect(() => {
    if (!user?.email) return;

    const stillRegistered = allUsers.some(
      (u) => u.email.toLowerCase() === user.email.toLowerCase()
    );

    if (!stillRegistered) {
      // Defer to avoid a synchronous state update inside the effect
      queueMicrotask(() => logout());
    }
  }, [user, allUsers, logout]);

  // Listen for storage events across tabs to keep users and session in sync
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === USERS_STORAGE_KEY) {
        setAllUsers(getInitialUsers());
      }
      if (e.key === 'user_email' || e.key === 'user_name') {
        const email = localStorage.getItem('user_email');
        if (email) {
          if (isLegacyDefaultEmail(email)) {
            clearStoredSession();
            setUser(null);
            return;
          }
          const currentUsers = getInitialUsers();
          const matched = currentUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
          if (matched) {
            setUser({ ...matched, isLoggedIn: true });
          }
        } else {
          setUser(null);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        allUsers,
        registerUser,
        updateUserAvatar,
        updateUserCover,
        updateUserProfile,
        login,
        logout,
        switchUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
