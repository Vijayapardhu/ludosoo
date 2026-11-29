/**
 * Sprint 2.1 auth scaffold — @react-native-firebase/auth v27 MODULAR API.
 * Native; needs `npx expo prebuild` + google-services.json / GoogleService-Info.plist (not committed). NOT verified on device.
 * No secrets. Server re-verifies ID token (Sprint 3). Providers enabled in Firebase console: Email/Password + Google.
 */
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithCredential,
  signInAnonymously,
  linkWithCredential,
  onAuthStateChanged,
  signOut,
  getIdToken,
  EmailAuthProvider,
  GoogleAuthProvider,
  type User,
} from "@react-native-firebase/auth";

export interface AuthState {
  readonly initializing: boolean;
  readonly user: User | null;
  readonly isGuest: boolean;
}

export interface AuthActions {
  getIdToken: () => Promise<string | null>;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string) => Promise<void>;
  /** Provide a Google ID token obtained via expo-auth-session / @react-native-google-signin; then RN Firebase signs in. */
  signInGoogleCredential: (idToken: string) => Promise<void>;
  signInGuest: () => Promise<void>; // anonymous; requires Anonymous provider enabled
  linkGuestWithEmail: (email: string, password: string) => Promise<void>; // guest -> permanent, SAME uid
  signOut: () => Promise<void>;
}

const AuthContext = createContext<(AuthState & AuthActions) | null>(null);

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const [state, setState] = useState<AuthState>({
    initializing: true,
    user: null,
    isGuest: false,
  });

  useEffect(() => {
    const auth = getAuth();
    const unsub = onAuthStateChanged(auth, (user) => {
      setState({
        initializing: false,
        user,
        isGuest: user?.isAnonymous ?? false,
      });
    });
    return unsub;
  }, []);

  const actions = useMemo<AuthActions>(() => {
    const auth = getAuth();
    return {
      getIdToken: async () => {
        const current = auth.currentUser;
        return current ? getIdToken(current) : null;
      },
      signInEmail: async (email, password) => {
        await signInWithEmailAndPassword(auth, email, password);
      },
      signUpEmail: async (email, password) => {
        await createUserWithEmailAndPassword(auth, email, password);
      },
      signInGoogleCredential: async (idToken) => {
        await signInWithCredential(
          auth,
          GoogleAuthProvider.credential(idToken),
        );
      },
      signInGuest: async () => {
        await signInAnonymously(auth);
      },
      linkGuestWithEmail: async (email, password) => {
        const current = auth.currentUser;
        if (!current) throw new Error("no current user to link");
        await linkWithCredential(
          current,
          EmailAuthProvider.credential(email, password),
        ); // preserves uid
      },
      signOut: async () => {
        await signOut(auth);
      },
    };
  }, []);

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState & AuthActions {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
