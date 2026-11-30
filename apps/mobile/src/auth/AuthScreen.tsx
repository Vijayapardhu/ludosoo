import React, { useState } from "react";
import { View, Text, TextInput } from "react-native";
import { useAuth } from "./AuthContext";
import { ScreenBackground } from "../components/ScreenBackground";
import { GameButton } from "../components/ui/GameButton";
import { colors, spacing, typography } from "../theme";

export function AuthScreen(): React.JSX.Element {
  const {
    initializing,
    user,
    isGuest,
    signInEmail,
    signUpEmail,
    signInGoogle,
    signInGuest,
    linkGuestWithEmail,
    signOut,
  } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (initializing)
    return <Text style={{ color: colors.text.primary }}>Loading.</Text>;

  const wrap = async (fn: () => Promise<void>) => {
    try {
      setError(null);
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <ScreenBackground>
      <View
        style={{
          flex: 1,
          padding: spacing[5],
          gap: spacing[3],
          justifyContent: "center",
        }}
      >
        <Text
          style={{
            ...typography.h1,
            color: colors.text.primary,
            textAlign: "center",
          }}
        >
          Ludosoo
        </Text>
        <Text
          style={{
            ...typography.body,
            color: colors.text.secondary,
            textAlign: "center",
          }}
        >
          {user
            ? isGuest
              ? "Guest"
              : (user.email ?? "Player")
            : "Sign in to play"}
        </Text>
        {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}
        <TextInput
          placeholder="email"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
          style={{
            backgroundColor: colors.bg.surface,
            color: colors.text.primary,
            padding: spacing[3],
            borderRadius: 8,
          }}
          placeholderTextColor={colors.text.muted}
        />
        <TextInput
          placeholder="password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          style={{
            backgroundColor: colors.bg.surface,
            color: colors.text.primary,
            padding: spacing[3],
            borderRadius: 8,
          }}
          placeholderTextColor={colors.text.muted}
        />
        <GameButton
          title="Sign in"
          onPress={() => void wrap(() => signInEmail(email, password))}
        />
        <GameButton
          title="Sign up"
          variant="secondary"
          onPress={() => void wrap(() => signUpEmail(email, password))}
        />
        <GameButton
          title="Continue with Google"
          variant="gold"
          onPress={() => void wrap(() => signInGoogle())}
        />
        <GameButton
          title="Continue as guest"
          variant="ghost"
          onPress={() => void wrap(() => signInGuest())}
        />
        {isGuest ? (
          <GameButton
            title="Link email"
            variant="secondary"
            onPress={() => void wrap(() => linkGuestWithEmail(email, password))}
          />
        ) : null}
        {user ? (
          <GameButton
            title="Sign out"
            variant="danger"
            onPress={() => void wrap(() => signOut())}
          />
        ) : null}
      </View>
    </ScreenBackground>
  );
}
