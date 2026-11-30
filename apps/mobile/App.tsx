import "@react-native-firebase/app";
import React, { useState } from "react";
import { useFonts, LilitaOne_400Regular } from "@expo-google-fonts/lilita-one";
import { Nunito_700Bold, Nunito_800ExtraBold } from "@expo-google-fonts/nunito";
import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import { ScreenBackground } from "./src/components/ScreenBackground";
import { Loader } from "./src/components/ui/Loader";
import { AuthScreen } from "./src/auth/AuthScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { GameScreen } from "./src/screens/GameScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";

function AppInner() {
  const { initializing, user } = useAuth();
  const [showGame, setShowGame] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  if (initializing) {
    return (
      <ScreenBackground>
        <Loader label="Loading Ludosoo..." />
      </ScreenBackground>
    );
  }
  if (!user) return <AuthScreen />;
  if (showGame) return <GameScreen onLeave={() => setShowGame(false)} />;
  if (showProfile)
    return <ProfileScreen onBack={() => setShowProfile(false)} />;
  return (
    <HomeScreen
      onPlay={() => setShowGame(true)}
      onProfile={() => setShowProfile(true)}
    />
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    LilitaOne_400Regular,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });
  if (!fontsLoaded) {
    return (
      <ScreenBackground>
        <Loader label="Loading fonts..." />
      </ScreenBackground>
    );
  }
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
