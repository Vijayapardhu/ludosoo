import "@react-native-firebase/app";
import React from "react";
import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { ScreenBackground } from "./src/components/ScreenBackground";
import { Loader } from "./src/components/ui/Loader";

function AppInner() {
  const { initializing, user } = useAuth();
  if (initializing) {
    return (
      <ScreenBackground>
        <Loader label="Loading Ludosoo..." />
      </ScreenBackground>
    );
  }
  return <RootNavigator />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
