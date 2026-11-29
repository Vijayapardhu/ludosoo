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
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import {
  getMessaging,
  requestPermission,
  getToken,
  onMessage,
  AuthorizationStatus,
  type RemoteMessage,
} from "@react-native-firebase/messaging";

export interface AuthState {
  readonly initializing: boolean;
  readonly user: User | null;
  readonly isGuest: boolean;
  /** FCM registration token (device-level). Null until granted. */
  readonly fcmToken: string | null;
}

export interface AuthActions {
  getIdToken: () => Promise<string | null>;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string) => Promise<void>;
  /** "Continue with Google": @react-native-google-signin -> Google ID token -> Firebase GoogleAuthProvider. */
  signInGoogleCredential: (idToken: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signInGuest: () => Promise<void>; // anonymous; requires Anonymous provider enabled
  linkGuestWithEmail: (email: string, password: string) => Promise<void>; // guest -> permanent, SAME uid
  signOut: () => Promise<void>;
  /** Request notification permission + refresh FCM token. */
  registerForRemoteNotifications: () => Promise<string | null>;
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
    fcmToken: null,
  });

  const auth = getAuth();
  const messaging = getMessaging();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setState((s) => ({
        ...s,
        initializing: false,
        user,
        isGuest: user?.isAnonymous ?? false,
      }));
    });

    // FCM: listen to foreground messages (app active).
    const onMessageUnsub = onMessage(
      messaging,
      (remoteMessage: RemoteMessage) => {
        // Foreground FCM message received — app can surface a local notification.
        console.log("FCM foreground message:", JSON.stringify(remoteMessage));
      },
    );

    // Register FCM token once a user signs in (or state initializes with a user).
    void registerForRemoteNotifications();

    return () => {
      unsub();
      onMessageUnsub();
    };
  }, []);

  const registerForRemoteNotifications = async (): Promise<string | null> => {
    try {
      const authStatus = await requestPermission(messaging);
      const enabled =
        authStatus === AuthorizationStatus.AUTHORIZED ||
        authStatus === AuthorizationStatus.PROVISIONAL;
      if (!enabled) return null;
      const token = await getToken(messaging);
      console.log("FCM_TOKEN:", token);
      setState((s) => ({ ...s, fcmToken: token }));
      return token;
    } catch (err) {
      console.warn("FCM registration failed:", (err as Error).message);
      return null;
    }
  };

  const actions = useMemo<AuthActions>(() => {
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
      signInGoogle: async () => {
        const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
        GoogleSignin.configure(
          webClientId
            ? { webClientId, offlineAccess: true }
            : { offlineAccess: true },
        );
        await GoogleSignin.hasPlayServices({
          showPlayServicesUpdateDialog: true,
        });
        const resp = await GoogleSignin.signIn();
        if (resp.type !== "success") return; // cancelled
        const idToken = resp.data.idToken;
        if (!idToken) throw new Error("Google sign-in returned no idToken");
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
      registerForRemoteNotifications,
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
