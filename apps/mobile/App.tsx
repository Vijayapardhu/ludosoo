/**
 * Sprint 4.1 — App root with conditional navigation.
 * Unsigned in → AuthScreen. Signed in → HomeScreen.
 */
import React from "react";
import "@react-native-firebase/app"; // load native Firebase app + auto-init from google-services.json (Android) / GoogleService-Info.plist (iOS)
import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import { AuthScreen } from "./src/auth/AuthScreen";
import { HomeScreen } from "./src/screens/HomeScreen";

function AppInner(): React.JSX.Element {
  const { initializing, user } = useAuth();
  if (initializing || !user) return <AuthScreen />;
  return <HomeScreen />;
}

export default function App(): React.JSX.Element {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
