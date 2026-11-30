import "@react-native-firebase/app";
import React, { useState, useEffect } from "react";
import { BackHandler, Alert, Platform } from "react-native";
import { useFonts, LilitaOne_400Regular } from "@expo-google-fonts/lilita-one";
import { Nunito_700Bold, Nunito_800ExtraBold } from "@expo-google-fonts/nunito";
import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import { GameSession } from "./src/ws/GameSession";
import { ScreenBackground } from "./src/components/ScreenBackground";
import { Loader } from "./src/components/ui/Loader";
import { LoginScreen } from "./src/auth/AuthScreen";
import { EmailAuthScreen } from "./src/auth/EmailAuthScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { GameScreen } from "./src/screens/GameScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { SplashScreen } from "./src/screens/SplashScreen";
import { OnboardingScreen } from "./src/screens/OnboardingScreen";
import { ProfileSetupScreen } from "./src/screens/ProfileSetupScreen";
import { CreateRoomScreen } from "./src/screens/CreateRoomScreen";
import { JoinRoomScreen } from "./src/screens/JoinRoomScreen";
import { LobbyScreen } from "./src/screens/LobbyScreen";
import { ResultScreen } from "./src/screens/ResultScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";
import { FriendsScreen } from "./src/screens/FriendsScreen";
import { TeamUpScreen } from "./src/screens/TeamUpScreen";
import { ComputerScreen } from "./src/screens/ComputerScreen";
import { PassNPlayScreen } from "./src/screens/PassNPlayScreen";

type Standing = {
  place: number;
  name: string;
  color: string;
  home: string;
  isUser: boolean;
};

function AppInner() {
  const { initializing, user } = useAuth();
  const [showGame, setShowGame] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [showEmailAuth, setShowEmailAuth] = useState(false);
  const [setupDone, setSetupDone] = useState(false);
  const [displayName, setDisplayName] = useState<string | undefined>(undefined);
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [matchResult, setMatchResult] = useState<Standing[]>([]);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showJoinRoom, setShowJoinRoom] = useState(false);
  const [showLobby, setShowLobby] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showFriends, setShowFriends] = useState(false);
  const [showTeamUp, setShowTeamUp] = useState(false);
  const [showComputer, setShowComputer] = useState(false);
  const [showPassNPlay, setShowPassNPlay] = useState(false);
  const [passStart, setPassStart] = useState<{
    mode: "quick" | "teamup";
    players: number;
    step: "lobby" | "setup";
  }>({ mode: "quick", players: 4, step: "setup" });
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const isHomeScreen =
    !initializing &&
    !showOnboarding &&
    !showEmailAuth &&
    !!user &&
    user.displayName &&
    setupDone &&
    !showResult &&
    !showSettings &&
    !showFriends &&
    !showTeamUp &&
    !showComputer &&
    !showPassNPlay &&
    !showGame &&
    !showProfile &&
    !showCreateRoom &&
    !showJoinRoom &&
    !showLobby;

  useEffect(() => {
    if (Platform.OS !== "android") return undefined;
    const onBack = () => {
      if (isHomeScreen) {
        setShowExitConfirm(true);
        return true;
      }
      setShowCreateRoom(false);
      setShowJoinRoom(false);
      setShowLobby(false);
      setShowSettings(false);
      setShowFriends(false);
      setShowTeamUp(false);
      setShowComputer(false);
      setShowPassNPlay(false);
      setShowGame(false);
      setShowProfile(false);
      setShowResult(false);
      return true;
    };
    const sub = BackHandler.addEventListener("hardwareBackPress", onBack);
    return () => {
      if (sub && typeof sub.remove === "function") sub.remove();
    };
  }, [isHomeScreen]);

  if (showExitConfirm) {
    Alert.alert(
      "Exit LudoSoo",
      "Do you want to close the app?",
      [
        {
          text: "Cancel",
          onPress: () => setShowExitConfirm(false),
          style: "cancel",
        },
        { text: "Yes", onPress: () => BackHandler.exitApp() },
      ],
      { cancelable: false },
    );
    return null;
  }

  if (initializing) {
    return <SplashScreen />;
  }

  if (showOnboarding && !user) {
    return <OnboardingScreen onComplete={() => setShowOnboarding(false)} />;
  }

  if (showEmailAuth) {
    return <EmailAuthScreen onBack={() => setShowEmailAuth(false)} />;
  }

  if (!user) return <LoginScreen onEmailAuth={() => setShowEmailAuth(true)} />;

  // New accounts (guest / email) pick an avatar + display name before the home screen.
  if (!user.displayName && !setupDone) {
    return (
      <ProfileSetupScreen
        onComplete={({ name, avatarIndex: idx }) => {
          setDisplayName(name);
          setAvatarIndex(idx);
          setSetupDone(true);
        }}
      />
    );
  }

  if (showCreateRoom) {
    return (
      <CreateRoomScreen
        onBack={() => setShowCreateRoom(false)}
        onCreate={(rulesetId, playerCount) => {
          GameSession.createRoom(rulesetId, playerCount);
          setShowCreateRoom(false);
          setShowLobby(true);
        }}
      />
    );
  }

  if (showJoinRoom) {
    return (
      <JoinRoomScreen
        onBack={() => setShowJoinRoom(false)}
        onJoin={(roomId) => {
          GameSession.joinRoom(roomId);
          setShowJoinRoom(false);
          setShowLobby(true);
        }}
      />
    );
  }

  if (showLobby) {
    return (
      <LobbyScreen
        onBack={() => setShowLobby(false)}
        onStart={() => setShowGame(true)}
      />
    );
  }

  if (showResult) {
    return (
      <ResultScreen
        standings={matchResult}
        onRematch={() => setShowResult(false)}
        onHome={() => setShowResult(false)}
      />
    );
  }

  if (showSettings) {
    return <SettingsScreen onBack={() => setShowSettings(false)} />;
  }

  if (showFriends) {
    return (
      <FriendsScreen
        onBack={() => setShowFriends(false)}
        onHome={() => setShowFriends(false)}
        onFriends={() => setShowFriends(true)}
        onProfile={() => {
          setShowFriends(false);
          setShowProfile(true);
        }}
      />
    );
  }

  if (showTeamUp) {
    return <TeamUpScreen onBack={() => setShowTeamUp(false)} />;
  }

  if (showComputer) {
    return <ComputerScreen onBack={() => setShowComputer(false)} />;
  }

  if (showPassNPlay) {
    return (
      <PassNPlayScreen
        onBack={() => setShowPassNPlay(false)}
        initialMode={passStart.mode}
        initialPlayers={passStart.players}
        initialStep={passStart.step}
      />
    );
  }

  if (showGame)
    return (
      <GameScreen
        onLeave={() => setShowGame(false)}
        onMatchEnd={(standings) => {
          setMatchResult(standings as Standing[]);
          setShowResult(true);
        }}
      />
    );

  if (showProfile)
    return (
      <ProfileScreen
        onBack={() => setShowProfile(false)}
        onHome={() => setShowProfile(false)}
        onFriends={() => {
          setShowProfile(false);
          setShowFriends(true);
        }}
        onProfile={() => setShowProfile(true)}
      />
    );

  return (
    <HomeScreen
      onCreateRoom={(rulesetId, playerCount) => {
        GameSession.createRoom(rulesetId, playerCount);
        setShowLobby(true);
      }}
      onJoinRoom={(roomId) => {
        GameSession.joinRoom(roomId);
        setShowLobby(true);
      }}
      onProfile={() => setShowProfile(true)}
      onSettings={() => setShowSettings(true)}
      onFriends={() => setShowFriends(true)}
      onPassNPlay={(mode, players, step = "lobby") => {
        setPassStart({ mode, players, step });
        setShowPassNPlay(true);
      }}
      displayName={displayName ?? user.displayName ?? undefined}
      avatarIndex={avatarIndex}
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
