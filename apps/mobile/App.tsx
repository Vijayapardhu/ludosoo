import "@react-native-firebase/app";
import React, { useState, useEffect, useRef } from "react";
import { BackHandler, Platform } from "react-native";
import { useFonts, LilitaOne_400Regular } from "@expo-google-fonts/lilita-one";
import { Nunito_700Bold, Nunito_800ExtraBold } from "@expo-google-fonts/nunito";
import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import {
  GameSession,
  type QueueState,
  type RoomPlayerView,
} from "./src/ws/GameSession";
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
import { NotificationsScreen } from "./src/screens/NotificationsScreen";
import { FriendsScreen } from "./src/screens/FriendsScreen";
import { TeamUpScreen } from "./src/screens/TeamUpScreen";
import { ComputerScreen } from "./src/screens/ComputerScreen";
import { PassNPlayScreen } from "./src/screens/PassNPlayScreen";
import { QuickMatchScreen } from "./src/screens/QuickMatchScreen";
import {
  loadPlayerProfile,
  savePlayerProfile,
} from "./src/offline/playerProfile";
import { getPreferences, loadPreferences } from "./src/settings/preferences";
import {
  loadNotifications,
  pruneFriendRequests,
  pushNotification,
  resolveInvitesForRoom,
  subscribeNotifications,
  unreadCount,
} from "./src/notifications/inbox";
import {
  subscribeForegroundPush,
  ensureUpdateTopic,
  onUpdatePush,
} from "./src/notifications/push";
import { GameDialog } from "./src/components/ui/GameDialog";
import Constants from "expo-constants";
import { downloadAndInstall, isNewerBuild } from "./src/update/install";
import type { AppUpdateView } from "./src/ws/GameSession";

type Standing = {
  place: number;
  name: string;
  color: string;
  home: string;
  isUser: boolean;
};

function AppInner() {
  const { initializing, user, getIdToken } = useAuth();
  const [showProfile, setShowProfile] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [showEmailAuth, setShowEmailAuth] = useState(false);
  const [setupDone, setSetupDone] = useState(false);
  const [displayName, setDisplayName] = useState<string | undefined>(undefined);
  const [roomPlayers, setRoomPlayers] = useState<RoomPlayerView[]>([]);
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [matchResult, setMatchResult] = useState<Standing[]>([]);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showJoinRoom, setShowJoinRoom] = useState(false);
  const [showLobby, setShowLobby] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [showFriends, setShowFriends] = useState(false);
  const [showTeamUp, setShowTeamUp] = useState(false);
  const [showComputer, setShowComputer] = useState(false);
  const [showPassNPlay, setShowPassNPlay] = useState(false);
  const [showQuickMatch, setShowQuickMatch] = useState(false);
  const [showOnlineGame, setShowOnlineGame] = useState(false);
  const [roomState, setRoomState] = useState<Record<string, unknown> | null>(
    null,
  );
  const [queueState, setQueueState] = useState<QueueState | null>(null);
  const [onlineRoomId, setOnlineRoomId] = useState<string | null>(null);
  const [mySeat, setMySeat] = useState<number | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [passStart, setPassStart] = useState<{
    mode: "quick" | "teamup";
    players: number;
    step: "lobby" | "setup";
  }>({ mode: "quick", players: 4, step: "setup" });
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [updatePrompt, setUpdatePrompt] = useState<AppUpdateView | null>(null);
  const [installingUpdate, setInstallingUpdate] = useState(false);
  const [invitePrompt, setInvitePrompt] = useState<{
    fromName: string;
    roomId: string;
  } | null>(null);
  /** Friend to invite once the room they asked for exists. */
  const [pendingInviteFriend, setPendingInviteFriend] = useState<{
    uid: string;
    name: string;
  } | null>(null);
  // Notification feed bookkeeping: which requests were already announced and
  // which friends existed at the previous friend.state push.
  const seenFriendRequests = useRef<Set<string>>(new Set());
  const knownFriends = useRef<Set<string> | null>(null);

  // Restore the name/avatar picked on this device so returning players skip setup.
  useEffect(() => {
    void (async () => {
      const stored = await loadPlayerProfile();
      if (!stored) return;
      setDisplayName((current) => current ?? stored.name);
      setAvatarIndex(stored.avatarIndex);
      setSetupDone(true);
    })();
  }, []);

  // Preferences (sound / haptics / alerts) and the notification inbox.
  useEffect(() => {
    void loadPreferences();
    void loadNotifications().then((list) =>
      setUnreadNotifications(unreadCount(list)),
    );
    const unsubscribe = subscribeNotifications((list) =>
      setUnreadNotifications(unreadCount(list)),
    );
    // Foreground FCM messages become inbox rows (no tray alert while open).
    const unsubscribePush = subscribeForegroundPush();
    return () => {
      unsubscribe();
      unsubscribePush();
    };
  }, []);

  // Send a queued friend invite as soon as the newly created room exists.
  useEffect(() => {
    if (!pendingInviteFriend || !onlineRoomId) return;
    GameSession.inviteFriend(pendingInviteFriend.uid, onlineRoomId);
    setSessionError(`Invite sent to ${pendingInviteFriend.name}`);
    setPendingInviteFriend(null);
  }, [pendingInviteFriend, onlineRoomId]);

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
    !showQuickMatch &&
    !showOnlineGame &&
    !showProfile &&
    !showCreateRoom &&
    !showJoinRoom &&
    !showLobby &&
    !showNotifications;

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
      setShowNotifications(false);
      setShowFriends(false);
      setShowTeamUp(false);
      setShowComputer(false);
      setShowPassNPlay(false);
      setShowQuickMatch(false);
      setShowOnlineGame(false);
      setShowProfile(false);
      setShowResult(false);
      return true;
    };
    const sub = BackHandler.addEventListener("hardwareBackPress", onBack);
    return () => {
      if (sub && typeof sub.remove === "function") sub.remove();
    };
  }, [isHomeScreen]);

  // Authoritative online session: the server owns room, queue and match state.
  useEffect(() => {
    const unsubscribe = GameSession.subscribe({
      onState: (state) => {
        setRoomState(state);
        setOnlineRoomId(GameSession.getRoomId());
        const uid = GameSession.getUid();
        const players = Array.isArray(state?.players)
          ? (state.players as Array<{ id?: string }>)
          : [];
        const seatFromUid = uid
          ? players.findIndex((player) => player.id === uid)
          : -1;
        if (seatFromUid >= 0) setMySeat(seatFromUid);
        else {
          const seat = GameSession.getSeat();
          if (seat !== null) setMySeat(seat);
        }
      },
      onPlayers: (seats) => setRoomPlayers(seats),
      onFriends: (state) => {
        if (!state) return;
        const activeIds = state.incoming.map((request) => request.requestId);
        pruneFriendRequests(activeIds);
        for (const request of state.incoming) {
          if (seenFriendRequests.current.has(request.requestId)) continue;
          seenFriendRequests.current.add(request.requestId);
          pushNotification({
            kind: "friend_request",
            title: `${request.displayName || "A player"} wants to be friends`,
            body: "Accept to add them - you can then invite each other to matches.",
            dedupeKey: `friend_request:${request.requestId}`,
            data: {
              requestId: request.requestId,
              uid: request.uid,
              name: request.displayName,
            },
          });
        }
        const previous = knownFriends.current;
        if (previous) {
          for (const friend of state.friends) {
            if (previous.has(friend.uid)) continue;
            pushNotification({
              kind: "friend_accepted",
              title: `${friend.displayName || "A player"} is now your friend`,
              body: "They appear on your friends list and can invite you to matches.",
              dedupeKey: `friend_accepted:${friend.uid}`,
              data: { uid: friend.uid, name: friend.displayName },
            });
          }
        }
        knownFriends.current = new Set(state.friends.map((f) => f.uid));
      },
      onQueue: (queue) => {
        setQueueState(queue);
        if (queue) {
          setShowQuickMatch(false);
          setShowLobby(true);
        }
      },
      onEvent: (event) => {
        // A friend invited this player: record it, then let them join.
        if (event.kind !== "friend.invited") return;
        const fromName = String(event.fromName ?? "A friend");
        const roomId = String(event.roomId ?? "");
        if (!roomId) return;
        pushNotification({
          kind: "match_invite",
          title: `${fromName} invited you to a match`,
          body: "Tap join to take the open seat in their room.",
          dedupeKey: `match_invite:${roomId}:${String(event.fromUid ?? "")}`,
          data: { roomId, name: fromName },
        });
        if (!getPreferences().alerts) return;
        setInvitePrompt({ fromName, roomId });
      },
      onError: (_code, message) => setSessionError(message),
    });
    return unsubscribe;
  }, []);

  // In-app update: the FCM `updates` topic plus a launch-time version check.
  // The dialog only appears when the published versionCode is newer than the
  // installed APK, so reconnects and restarts cannot nag on the same build.
  useEffect(() => {
    ensureUpdateTopic();
    const installed = Number(Constants.expoConfig?.android?.versionCode ?? 1);
    const consider = (update: AppUpdateView | null) => {
      if (isNewerBuild(update, installed)) setUpdatePrompt(update);
    };
    const unsubscribe = GameSession.subscribe({ onUpdate: consider });
    const offPush = onUpdatePush(consider);
    GameSession.checkForUpdate();
    return () => {
      unsubscribe();
      offPush();
    };
  }, []);

  // A match may only begin once every seat is filled with a real player.
  useEffect(() => {
    if (!roomState) return;
    const players = Array.isArray(roomState.players)
      ? (roomState.players as Array<{ id?: string }>)
      : [];
    if (players.length === 0) return;
    const full = players.every((player) => {
      const id = String(player.id ?? "");
      return id.length > 0 && !id.startsWith("__placeholder");
    });
    if (!full) return;
    setShowLobby(false);
    setShowQuickMatch(false);
    setShowOnlineGame(true);
    setSessionError(null);
  }, [roomState]);

  // Any path into a room closes the invite rows for that room. Declared as a
  // hoisted function because the subscribe handler is registered on the first
  // render, which returns early before this point.
  function joinOnlineRoom(roomId: string) {
    resolveInvitesForRoom(roomId);
    GameSession.joinRoom(roomId);
  }

  const renderContent = () => {
    if (initializing) {
      return <SplashScreen />;
    }

    if (showOnboarding && !user) {
      return <OnboardingScreen onComplete={() => setShowOnboarding(false)} />;
    }

    if (showEmailAuth) {
      return <EmailAuthScreen onBack={() => setShowEmailAuth(false)} />;
    }

    if (!user)
      return <LoginScreen onEmailAuth={() => setShowEmailAuth(true)} />;

    // New accounts (guest / email) pick an avatar + display name before the home screen.
    if (!user.displayName && !setupDone) {
      return (
        <ProfileSetupScreen
          onComplete={({ name, avatarIndex: idx }) => {
            setDisplayName(name);
            setAvatarIndex(idx);
            setSetupDone(true);
            void savePlayerProfile({ name, avatarIndex: idx });
            // Re-hello so the server stores the chosen public name.
            void (async () => {
              const token = await getIdToken();
              if (token) GameSession.authenticate(token, name);
            })();
          }}
        />
      );
    }

    // Any path into a room closes the invite rows for that room.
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
            joinOnlineRoom(roomId);
            setShowJoinRoom(false);
            setShowLobby(true);
          }}
        />
      );
    }

    if (showQuickMatch) {
      return (
        <QuickMatchScreen
          connected={GameSession.isConnected()}
          error={sessionError}
          onBack={() => {
            setShowQuickMatch(false);
            setSessionError(null);
          }}
          onSearch={(playerCount) => {
            setSessionError(null);
            GameSession.quickMatch(playerCount);
          }}
        />
      );
    }

    if (showLobby) {
      return (
        <LobbyScreen
          onBack={() => {
            if (queueState) GameSession.cancelQuickMatch();
            else GameSession.leaveRoom();
            setShowLobby(false);
          }}
          queueState={queueState}
          roomId={onlineRoomId}
          roomState={roomState}
          mySeat={mySeat}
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
      return (
        <SettingsScreen
          onBack={() => setShowSettings(false)}
          onHome={() => setShowSettings(false)}
          onFriends={() => {
            setShowSettings(false);
            setShowFriends(true);
          }}
          onProfile={() => {
            setShowSettings(false);
            setShowProfile(true);
          }}
          onNotifications={() => {
            setShowSettings(false);
            setShowNotifications(true);
          }}
          displayName={displayName ?? user.displayName ?? undefined}
        />
      );
    }

    if (showNotifications) {
      return (
        <NotificationsScreen
          onBack={() => setShowNotifications(false)}
          onHome={() => setShowNotifications(false)}
          onFriends={() => {
            setShowNotifications(false);
            setShowFriends(true);
          }}
          onProfile={() => {
            setShowNotifications(false);
            setShowProfile(true);
          }}
          onOpenFriends={() => {
            setShowNotifications(false);
            setShowFriends(true);
          }}
          onJoinRoom={(roomId) => {
            joinOnlineRoom(roomId);
            setShowNotifications(false);
            setShowLobby(true);
          }}
        />
      );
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
          onInviteFriend={(uid, name) => {
            if (onlineRoomId) {
              GameSession.inviteFriend(uid, onlineRoomId);
              setSessionError(`Invite sent to ${name}`);
              return;
            }
            // No room yet: open one and invite as soon as the server confirms it.
            setPendingInviteFriend({ uid, name });
            GameSession.createRoom("classic-v1", 4);
            setShowFriends(false);
            setShowLobby(true);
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

    if (showOnlineGame && roomState)
      return (
        <GameScreen
          state={roomState}
          mySeat={mySeat}
          players={roomPlayers}
          error={sessionError}
          onLeave={() => {
            GameSession.leaveRoom();
            setShowOnlineGame(false);
            setRoomState(null);
            setMySeat(null);
          }}
          onMatchEnd={(standings) => {
            setMatchResult(standings as Standing[]);
            const mine = (standings as Standing[]).find((row) => row.isUser);
            if (mine) {
              pushNotification({
                kind: "match_result",
                title:
                  mine.place === 1
                    ? "You won the match"
                    : `You finished #${mine.place}`,
                body:
                  mine.place === 1
                    ? "First place - the trophy is yours."
                    : "Your profile record has the full table.",
                dedupeKey: `match_result:${onlineRoomId ?? "local"}`,
                data: { placement: mine.place, players: standings.length },
              });
            }
            setShowOnlineGame(false);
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
          displayName={displayName ?? user.displayName ?? undefined}
          avatarIndex={avatarIndex}
          onAvatarChange={(index) => setAvatarIndex(index)}
        />
      );

    return (
      <HomeScreen
        onQuickMatch={() => {
          setSessionError(null);
          setShowQuickMatch(true);
        }}
        onCreateRoom={(rulesetId, playerCount) => {
          GameSession.createRoom(rulesetId, playerCount);
          setShowLobby(true);
        }}
        onJoinRoom={(roomId) => {
          joinOnlineRoom(roomId);
          setShowLobby(true);
        }}
        onProfile={() => setShowProfile(true)}
        onSettings={() => setShowSettings(true)}
        onNotifications={() => setShowNotifications(true)}
        unreadNotifications={unreadNotifications}
        onFriends={() => setShowFriends(true)}
        onPassNPlay={(mode, players, step = "lobby") => {
          setPassStart({ mode, players, step });
          setShowPassNPlay(true);
        }}
        displayName={displayName ?? user.displayName ?? undefined}
        avatarIndex={avatarIndex}
      />
    );
  };

  return (
    <>
      {renderContent()}
      <GameDialog
        visible={showExitConfirm}
        title="Exit LudoSoo"
        message="Do you want to close the app?"
        onDismiss={() => setShowExitConfirm(false)}
        actions={[
          {
            label: "Cancel",
            variant: "cancel",
            onPress: () => setShowExitConfirm(false),
          },
          {
            label: "Yes",
            onPress: () => BackHandler.exitApp(),
          },
        ]}
      />
      <GameDialog
        visible={updatePrompt !== null}
        title={
          installingUpdate
            ? "Downloading update"
            : `Update to ${updatePrompt?.version ?? ""}`
        }
        message={
          installingUpdate
            ? "The APK is downloading. Android will ask you to confirm the install."
            : updatePrompt?.notes?.trim() ||
              "A newer LudoSoo build is available. Download and install it now."
        }
        onDismiss={() => {
          if (installingUpdate) return;
          setUpdatePrompt(null);
        }}
        actions={
          installingUpdate
            ? []
            : [
                {
                  label: "Later",
                  variant: "cancel",
                  onPress: () => setUpdatePrompt(null),
                },
                {
                  label: "Download",
                  onPress: () => {
                    const update = updatePrompt;
                    if (!update) return;
                    setInstallingUpdate(true);
                    void downloadAndInstall(update)
                      .catch(() => {
                        // Keep the dialog open so the player can retry.
                      })
                      .finally(() => setInstallingUpdate(false));
                  },
                },
              ]
        }
      />
      <GameDialog
        visible={invitePrompt !== null}
        title={`${invitePrompt?.fromName ?? "A friend"} invited you`}
        message="Join their LudoSoo match?"
        onDismiss={() => setInvitePrompt(null)}
        actions={[
          {
            label: "Later",
            variant: "cancel",
            onPress: () => setInvitePrompt(null),
          },
          {
            label: "Join",
            onPress: () => {
              const roomId = invitePrompt?.roomId;
              setInvitePrompt(null);
              if (!roomId) return;
              joinOnlineRoom(roomId);
              setShowFriends(false);
              setShowProfile(false);
              setShowNotifications(false);
              setShowQuickMatch(false);
              setShowLobby(true);
            },
          },
        ]}
      />
    </>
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
