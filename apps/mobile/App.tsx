import "@react-native-firebase/app";
import React, { useState } from "react";
import { useFonts, LilitaOne_400Regular } from "@expo-google-fonts/lilita-one";
import { Nunito_700Bold, Nunito_800ExtraBold } from "@expo-google-fonts/nunito";
import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import { ScreenBackground } from "./src/components/ScreenBackground";
import { Loader } from "./src/components/ui/Loader";
import { LoginScreen } from "./src/auth/AuthScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { GameScreen } from "./src/screens/GameScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { SplashScreen } from "./src/screens/SplashScreen";
import { OnboardingScreen } from "./src/screens/OnboardingScreen";
import { ProfileSetupScreen } from "./src/screens/ProfileSetupScreen";

function AppInner() {
  const { initializing, user } = useAuth();
  const [showGame, setShowGame] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showProfileSetup, setShowProfileSetup] = useState(false);

  if (initializing) {
    return <SplashScreen />;
  }

  if (showOnboarding && !user) {
    return <OnboardingScreen onComplete={() => setShowOnboarding(false)} />;
  }

  if (!user) return <LoginScreen />;
  if (showProfileSetup) {
    return <ProfileSetupScreen onComplete={() => setShowProfileSetup(false)} />;
  }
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
