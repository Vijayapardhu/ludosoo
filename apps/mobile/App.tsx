import "@react-native-firebase/app";
import React from "react";
import { useFonts, LilitaOne_400Regular } from "@expo-google-fonts/lilita-one";
import { Nunito_700Bold, Nunito_800ExtraBold } from "@expo-google-fonts/nunito";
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
