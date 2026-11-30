import React, { useState } from "react";
import { View, Text, TouchableOpacity, TextInput, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Rect, Path } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { GameButton } from "../components/ui/GameButton";
import { colors, spacing, typography, radii } from "../theme";

type Mode = "login" | "register";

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
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showEmailPass, setShowEmailPass] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (initializing) return null;

  if (user) {
    return (
      <View style={styles.root}>
        <LinearGradient
          colors={["#2A62D6", "#123C9C", "#0A2159"]}
          start={{ x: 0.25, y: 0.05 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.loggedIn}>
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
          <Text style={styles.welcome}>
            Welcome, {isGuest ? "Guest" : user.email ?? "Player"}
          </Text>
          <GameButton title="Continue" variant="gold" onPress={() => {}} />
          <GameButton title="Sign out" variant="danger" onPress={() => void signOut()} />
        </View>
      </View>
    );
  }

  const wrap = async (fn: () => Promise<void>) => {
    try {
      setError(null);
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const isLogin = mode === "login";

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
        </View>

        <View style={styles.card}>
          <View style={styles.tabs}>
            <TabButton label="Log In" active={isLogin} onPress={() => setMode("login")} />
            <TabButton label="Register" active={!isLogin} onPress={() => setMode("register")} />
          </View>

          {error ? (
            <View style={styles.errorWrap}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Primary: Continue with Google */}
          <GameButton
            title="Continue with Google"
            variant="gold"
            onPress={() => void wrap(() => signInGoogle())}
          />
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Primary: Continue as guest */}
          <GameButton
            title="Continue as guest"
            variant="ghost"
            onPress={() => void wrap(() => signInGuest())}
          />

          {/* Secondary: Email + Password - hidden by default */}
          <TouchableOpacity style={styles.emailPassToggle} onPress={() => setShowEmailPass(!showEmailPass)}>
            <Text style={[styles.emailPassLabel, showEmailPass && styles.emailPassLabelOpen]}>
              {showEmailPass ? "Hide email sign in" : "Sign in with email"}
            </Text>
          </TouchableOpacity>

          {showEmailPass ? (
            <View style={styles.secondary}>
              <Text style={styles.secondaryLabel}>
                {isLogin ? "Log in with email" : "Register with email"}
              </Text>
              <View style={styles.fieldWrap}>
                <TextInput
                  placeholder="Email"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                  style={styles.fieldInput}
                  placeholderTextColor={colors.text.muted}
                />
              </View>
              <View style={styles.fieldWrap}>
                <TextInput
                  placeholder="Password"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  style={styles.fieldInput}
                  placeholderTextColor={colors.text.muted}
                />
              </View>
              {isLogin ? (
                <GameButton
                  title="Log in"
                  variant="blue"
                  onPress={() => void wrap(() => signInEmail(email, password))}
                />
              ) : (
                <>
                  <View style={styles.fieldWrap}>
                    <TextInput
                      placeholder="Confirm password"
                      secureTextEntry
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      style={styles.fieldInput}
                      placeholderTextColor={colors.text.muted}
                    />
                  </View>
                  <GameButton
                    title="Register"
                    variant="blue"
                    onPress={() => void wrap(() => signUpEmail(email, password))}
                  />
                  {isGuest ? (
                    <GameButton
                      title="Link guest account"
                      variant="gold"
                      onPress={() =>
                        void wrap(() => linkGuestWithEmail(email, password))
                      }
                    />
                  ) : null}
                </>
              )}
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

function TabButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.tab, active && styles.tabActive]}
      onPress={onPress}
    >
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: "center",
    padding: spacing[5],
  },
  logoWrap: { alignItems: "center", marginBottom: spacing[6] },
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
    marginTop: 4,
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
  tabs: {
    flexDirection: "row",
    marginBottom: spacing[5],
  },
  tab: {
    flex: 1,
    paddingVertical: spacing[2],
    borderBottomWidth: 2,
    borderBottomColor: colors.border.subtle,
    alignItems: "center",
  },
  tabActive: {
    borderBottomColor: colors.gold,
  },
  tabLabel: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 15,
    color: colors.text.muted,
  },
  tabLabelActive: {
    color: colors.text.primary,
  },
  errorWrap: {
    marginBottom: spacing[4],
  },
  errorText: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
    color: colors.error,
    textAlign: "center",
    marginBottom: spacing[2],
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: spacing[4],
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border.subtle,
  },
  dividerText: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 12,
    color: colors.text.muted,
    marginHorizontal: spacing[2],
  },
  emailPassToggle: {
    paddingVertical: spacing[3],
    alignItems: "center",
  },
  emailPassLabel: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
    color: colors.text.secondary,
    textDecorationLine: "underline",
  },
  emailPassLabelOpen: {
    color: colors.gold,
  },
  secondary: {
    marginTop: spacing[3],
  },
  secondaryLabel: {
    fontFamily: "Nunito_800ExtraBold",
    fontSize: 13,
    color: colors.text.muted,
    marginBottom: spacing[3],
    textAlign: "center",
  },
  fieldWrap: {
    marginBottom: spacing[3],
  },
  fieldInput: {
    backgroundColor: colors.field,
    color: colors.text.inverse,
    padding: spacing[3],
    borderRadius: radii.sm,
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
  },
  loggedIn: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing[5],
  },
  welcome: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    color: colors.text.primary,
    marginVertical: spacing[3],
  },
});
