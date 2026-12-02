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
import { AppState } from "react-native";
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
import { GameSession } from "../ws/GameSession";
import { loadPlayerProfile } from "../offline/playerProfile";

export interface AuthState {
  readonly initializing: boolean;
  readonly user: User | null;
  readonly isGuest: boolean;
  /** FCM registration token (device-level). Null until granted. */
  readonly fcmToken: string | null;
  /** Presence connection state. */
  readonly presenceState: "online" | "offline" | null;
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
  /** Guest -> permanent Google account, SAME uid (progress, friends and stats are kept). */
  linkGuestWithGoogle: () => Promise<void>;
  /** Re-read the Firebase user after linking so `isGuest` and providers refresh. */
  refreshAuthState: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Request notification permission + refresh FCM token. */
  registerForRemoteNotifications: () => Promise<string | null>;
  /** Write presence to RTDB (online/offline). */
  setPresence: (state: "online" | "offline") => Promise<void>;
}

const AuthContext = createContext<(AuthState & AuthActions) | null>(null);

/** Thrown when the player closes the native Google sheet (not an error). */
class GoogleCancelled extends Error {}

/** Native Google sheet -> Google ID token (shared by sign-in and guest linking). */
async function requestGoogleIdToken(): Promise<string> {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  GoogleSignin.configure(
    webClientId
      ? { webClientId, offlineAccess: true }
      : { offlineAccess: true },
  );
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const resp = await GoogleSignin.signIn();
  if (resp.type !== "success") throw new GoogleCancelled("cancelled");
  const idToken = resp.data.idToken;
  if (!idToken) throw new Error("Google sign-in returned no idToken");
  return idToken;
}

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
    presenceState: null,
  });

  const auth = getAuth();
  const messaging = getMessaging();

  // RTDB presence not configured in this build; presence is a no-op.
  // (Can be enabled with @react-native-firebase/database + native rebuild.)

  // Presence write helper (RTDB presence/{uid}) — best-effort, isolated.
  const writePresence = async (
    uid: string,
    connectionState: "online" | "offline",
  ): Promise<void> => {
    setState((s) => ({ ...s, presenceState: connectionState }));
    // RTDB presence not configured in this build; no-op.
    // (Can be enabled with @react-native-firebase/database + native rebuild.)
    void uid;
    void connectionState;
  };

  // WS game server URL (dev default; overridable via env).
  const wsUrl =
    process.env.EXPO_PUBLIC_GAME_SERVER_URL ?? "ws://localhost:3000/ws";
  let wsConnected = false;

  // Connect to WS server and authenticate when a user signs in.
  const connectAndAuth = async (u: any) => {
    if (wsConnected && GameSession.isConnected()) return;
    try {
      await GameSession.connect(wsUrl);
      // Use passed user, fall back to currentUser.
      const current = u ?? auth.currentUser;
      const token = await getIdToken(current, true);
      if (!token) {
        console.warn("WS auth: no Firebase ID token");
        return;
      }
      GameSession.authenticate(token);
      await GameSession.waitForAuth(8000);
      wsConnected = true;
      // Hello may have raced the profile setup; re-hello with the stored name.
      const profile = await loadPlayerProfile();
      if (profile) GameSession.authenticate(token, profile.name);
    } catch (err) {
      wsConnected = false;
      console.warn(
        "WS connect/auth failed:",
        (err as Error)?.message ?? String(err),
        (err as Error)?.stack ?? "",
      );
    }
  };

  useEffect(() => {
    // GameSession: init WS message handlers FIRST so `server.welcome`
    // (→ currentUid) and match events are never missed.
    GameSession.init(
      (state) => {
        console.log("Match state:", JSON.stringify(state));
      },
      (event) => {
        console.log("Match event:", JSON.stringify(event));
      },
      (code, message) => {
        console.error("Game error:", code, message);
      },
    );

    const unsub = onAuthStateChanged(auth, (user) => {
      setState((s) => ({
        ...s,
        initializing: false,
        user,
        isGuest: user?.isAnonymous ?? false,
      }));
      // Write presence on sign-in / sign-out.
      void (user ? writePresence(user.uid, "online") : Promise.resolve());
      // Connect + authenticate WS on sign-in.
      if (user) void connectAndAuth(user);
    });

    // FCM: listen to foreground messages (app active).
    const onMessageUnsub = onMessage(
      messaging,
      (remoteMessage: RemoteMessage) => {
        // Foreground FCM message received — app can surface a local notification.
        console.log("FCM foreground message:", JSON.stringify(remoteMessage));
      },
    );

    // AppState: presence heartbeat on foreground/background.
    const appStateSub = AppState.addEventListener("change", (nextAppState) => {
      const user = auth.currentUser;
      if (!user) return;
      const online = nextAppState === "active";
      void writePresence(user.uid, online ? "online" : "offline");
    });

    // Register FCM token once a user signs in (or state initializes with a user).
    void registerForRemoteNotifications();

    return () => {
      unsub();
      onMessageUnsub();
      appStateSub.remove();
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
        try {
          const idToken = await requestGoogleIdToken();
          await signInWithCredential(
            auth,
            GoogleAuthProvider.credential(idToken),
          );
        } catch (err) {
          if (err instanceof GoogleCancelled) return; // user closed the sheet
          throw err;
        }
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
      linkGuestWithGoogle: async () => {
        const current = auth.currentUser;
        if (!current) throw new Error("no current user to link");
        const idToken = await requestGoogleIdToken();
        await linkWithCredential(
          current,
          GoogleAuthProvider.credential(idToken),
        ); // preserves uid
      },
      refreshAuthState: async () => {
        const current = auth.currentUser;
        if (current) await current.reload();
        const refreshed = auth.currentUser;
        setState((s) => ({
          ...s,
          initializing: false,
          user: refreshed,
          isGuest: refreshed?.isAnonymous ?? false,
        }));
      },
      signOut: async () => {
        await signOut(auth);
      },
      registerForRemoteNotifications,
      setPresence: async (connectionState) => {
        const current = auth.currentUser;
        if (!current) throw new Error("no current user to set presence");
        await writePresence(current.uid, connectionState);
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
