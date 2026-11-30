import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { GameButton } from "../components/ui/GameButton";
import { colors, spacing, typography, radii } from "../theme";

export function LoginScreen(): React.ReactNode {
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

  if (initializing) return null;

  const wrap = async (fn: () => Promise<void>) => {
    try {
      setError(null);
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>
        <View style={styles.logoWrap}>
          <View style={styles.pawns}>
            {["#E53946", "#22A858", "#FFD21F", "#2BA3F5"].map((c, i) => (
              <Svg key={i} width={30} height={38} viewBox="0 0 28 34">
                <Path
                  d="M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z"
                  fill={c}
                  stroke="#fff"
                  strokeWidth={2}
                />
              </Svg>
            ))}
          </View>
          <Text style={styles.logo}>LUDOSOO</Text>
          <Text style={styles.tagline}>Fair dice. Real strategy.</Text>
        </View>

        {user ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {isGuest ? "Guest Account" : "Account"}
            </Text>
            <Text style={styles.cardSub}>
              {isGuest ? "Playing as guest" : user.email ?? "Player"}
            </Text>
            <GameButton
              title="Sign out"
              variant="danger"
              onPress={() => void wrap(() => signOut())}
            />
            {isGuest ? (
              <GameButton
                title="Link email to save progress"
                variant="blue"
                onPress={() =>
                  void wrap(() => linkGuestWithEmail(email, password))
                }
              />
            ) : null}
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Sign in</Text>
            {error ? (
              <View style={styles.errorWrap}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Email</Text>
              <TextInput
                placeholder="you@example.com"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                style={styles.fieldInput}
                placeholderTextColor={colors.text.muted}
              />
            </View>
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Password</Text>
              <TextInput
                placeholder="••••••••"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                style={styles.fieldInput}
                placeholderTextColor={colors.text.muted}
              />
            </View>
            <GameButton
              title="Sign in"
              onPress={() => void wrap(() => signInEmail(email, password))}
            />
            <GameButton
              title="Sign up"
              variant="blue"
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
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: "center",
    padding: spacing[5],
  },
  logoWrap: {
    alignItems: "center",
    marginBottom: spacing[5],
  },
  pawns: {
    flexDirection: "row",
    gap: 8,
    height: 38,
    justifyContent: "center",
  },
  logo: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 56,
    lineHeight: 60,
    color: colors.goldLight,
    textShadowColor: "#7A4A00",
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 0,
  },
  tagline: {
    fontFamily: "Nunito_700Bold",
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: spacing[1],
  },
  card: {
    backgroundColor: colors.card.bg,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.card.border,
    padding: spacing[5],
    width: "100%",
    maxWidth: 320,
    alignSelf: "center",
  },
  cardTitle: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 32,
    color: colors.text.primary,
    marginBottom: spacing[2],
  },
  cardSub: {
    fontFamily: "Nunito_700Bold",
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: spacing[4],
  },
  fieldWrap: {
    marginBottom: spacing[3],
  },
  fieldLabel: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
    color: colors.text.secondary,
    marginBottom: spacing[1],
  },
  fieldInput: {
    backgroundColor: colors.field,
    color: colors.text.inverse,
    padding: spacing[3],
    borderRadius: radii.sm,
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
  },
  errorWrap: {
    marginBottom: spacing[3],
  },
  errorText: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
    color: colors.error,
    marginBottom: spacing[2],
  },
});
