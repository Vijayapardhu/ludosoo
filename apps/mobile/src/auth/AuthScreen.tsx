import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Image,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "../auth/AuthContext";
import { Toast } from "../components/ui/Toast";
import { colors, spacing, typography, radii } from "../theme";

const loginCharacter = require("../../assets/images/login-character.png");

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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    kind: "info" | "success" | "error" | "warn";
  } | null>(null);

  if (initializing) return null;

  const showToast = (
    message: string,
    kind: "info" | "success" | "error" | "warn" = "error",
  ) => {
    setToast({ message, kind });
    setTimeout(() => setToast(null), 4000);
  };

  const userFriendlyError = (e: unknown): string => {
    const msg = (e as Error)?.message || "Something went wrong";
    const m = msg.toLowerCase();
    if (m.includes("invalid email") || m.includes("malformed"))
      return "Please enter a valid email address";
    if (m.includes("user not found") || m.includes("user-not-found"))
      return "No account found with this email";
    if (m.includes("wrong password") || m.includes("invalid-password"))
      return "Incorrect password. Please try again";
    if (m.includes("email already in use") || m.includes("already exists"))
      return "An account with this email already exists";
    if (m.includes("network") || m.includes("network-request-failed"))
      return "No internet connection. Please try again";
    if (m.includes("too many requests") || m.includes("rate limit"))
      return "Too many attempts. Please wait and try again";
    if (m.includes("weak password"))
      return "Password is too weak. Please try again";
    return "Something went wrong. Please try again";
  };

  const wrap = async (fn: () => Promise<void>) => {
    try {
      setToast(null);
      await fn();
    } catch (e) {
      showToast(userFriendlyError(e), "error");
    }
  };

  const isLogin = mode === "login";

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
          <Image source={loginCharacter} style={styles.characterImage} />
          <Text style={styles.logo}>LUDOSOO</Text>
          <Text style={styles.subtitle}>Sign in to get started</Text>
          <Text style={styles.welcome}>
            Welcome, {isGuest ? "Guest" : (user.email ?? "Player")}
          </Text>
          <TouchableOpacity style={styles.btnGold} onPress={() => {}}>
            <Text style={styles.btnGoldText}>Continue</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.btnDanger}
            onPress={() => void signOut()}
          >
            <Text style={styles.btnDangerText}>Sign out</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {toast && (
        <Toast
          message={toast.message}
          kind={toast.kind}
          visible
          onHide={() => setToast(null)}
        />
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "position" : "padding"}
        style={{ flex: 1 }}
      >
        <View style={styles.logoWrap}>
          <Image source={loginCharacter} style={styles.characterImage} />
          <View style={styles.pawnRow}>
            {["#E53946", "#22A858", "#FFD21F", "#2BA3F5"].map((c, i) => (
              <View key={i} style={[styles.pawn, { backgroundColor: c }]} />
            ))}
          </View>
          <Text style={styles.logo}>LUDOSOO</Text>
          <Text style={styles.subtitle}>Sign in to get started</Text>
        </View>

        <View style={styles.btnContainer}>
          <TouchableOpacity
            style={styles.btnGold}
            onPress={() => void wrap(() => signInGoogle())}
          >
            <View style={styles.btnGoldIcon}>
              <Text style={styles.btnGoldLetter}>G</Text>
            </View>
            <Text style={styles.btnGoldText}>Continue with Google</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.btnBlue}
            onPress={() => void wrap(() => signInGuest())}
          >
            <Text style={styles.btnBlueText}>Continue as Guest</Text>
          </TouchableOpacity>
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>
          <TouchableOpacity
            style={styles.btnBlue}
            onPress={() => setShowEmailPass(true)}
          >
            <Text style={styles.btnBlueText}>Use email</Text>
          </TouchableOpacity>
        </View>

        {showEmailPass ? (
          <View style={styles.emailCard}>
            <View style={styles.tabs}>
              <TouchableOpacity
                style={[styles.tab, isLogin && styles.tabActive]}
                onPress={() => setMode("login")}
              >
                <Text
                  style={[styles.tabLabel, isLogin && styles.tabLabelActive]}
                >
                  Log In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, !isLogin && styles.tabActive]}
                onPress={() => setMode("register")}
              >
                <Text
                  style={[styles.tabLabel, !isLogin && styles.tabLabelActive]}
                >
                  Register
                </Text>
              </TouchableOpacity>
            </View>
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
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                style={styles.fieldInput}
                placeholderTextColor={colors.text.muted}
              />
              <TouchableOpacity
                style={styles.eyeWrap}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Text style={styles.eyeText}>{showPassword ? "👁" : "🙈"}</Text>
              </TouchableOpacity>
            </View>
            {isLogin ? (
              <TouchableOpacity
                style={styles.btnBlue}
                onPress={() => void wrap(() => signInEmail(email, password))}
              >
                <Text style={styles.btnBlueText}>Sign in</Text>
              </TouchableOpacity>
            ) : (
              <>
                <View style={styles.fieldWrap}>
                  <TextInput
                    placeholder="Confirm password"
                    secureTextEntry={!showConfirmPassword}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    style={styles.fieldInput}
                    placeholderTextColor={colors.text.muted}
                  />
                  <TouchableOpacity
                    style={styles.eyeWrap}
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    <Text style={styles.eyeText}>
                      {showConfirmPassword ? "👁" : "🙈"}
                    </Text>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  style={styles.btnBlue}
                  onPress={() => void wrap(() => signUpEmail(email, password))}
                >
                  <Text style={styles.btnBlueText}>Sign up</Text>
                </TouchableOpacity>
                {isGuest ? (
                  <TouchableOpacity
                    style={styles.btnGold}
                    onPress={() =>
                      void wrap(() => linkGuestWithEmail(email, password))
                    }
                  >
                    <Text style={styles.btnGoldText}>Link guest account</Text>
                  </TouchableOpacity>
                ) : null}
              </>
            )}
          </View>
        ) : null}

        <View style={styles.terms}>
          <Text style={styles.termsText}>
            By continuing you accept the{" "}
            <Text style={styles.termsLink}>Terms</Text> and{" "}
            <Text style={styles.termsLink}>Privacy Policy</Text>.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  logoWrap: {
    alignItems: "center",
    marginBottom: spacing[6],
  },
  characterImage: {
    width: 160,
    height: 160,
    marginBottom: spacing[2],
  },
  pawnRow: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
  },
  logo: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 56,
    lineHeight: 60,
    color: "#FFD34D",
    textShadowColor: "#7A4A00",
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 0,
    marginTop: 4,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.text.secondary,
    marginTop: spacing[1],
  },
  pawn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginHorizontal: 4,
  },
  btnContainer: {
    paddingHorizontal: 24,
    gap: 16,
  },
  btnGold: {
    height: 56,
    borderRadius: 14,
    backgroundColor: "#E59A0B",
    borderWidth: 3,
    borderColor: "#fff3c4",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  btnGoldIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#2F6BEA",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  btnGoldLetter: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
  },
  btnGoldText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    letterSpacing: 0.5,
    color: "#2B1A00",
  },
  btnBlue: {
    height: 56,
    borderRadius: 14,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#7FA4F5",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  btnBlueText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    letterSpacing: 0.5,
    color: "#fff",
  },
  btnDanger: {
    height: 48,
    borderRadius: 14,
    backgroundColor: "#0A1F57",
    borderWidth: 2,
    borderColor: "#FF6B7A",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  btnDangerText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 19,
    letterSpacing: 0.5,
    color: "#FFB3BB",
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 22,
  },
  dividerLine: {
    flex: 1,
    height: 2,
    backgroundColor: "#4F7BE0",
  },
  dividerText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#B9CBF5",
    marginHorizontal: 10,
  },
  emailCard: {
    backgroundColor: colors.card.bg,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: "#F5B82E",
    padding: 34,
    width: "100%",
    maxWidth: 340,
    alignSelf: "center",
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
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
  fieldWrap: {
    marginBottom: spacing[3],
    position: "relative",
  },
  fieldInput: {
    backgroundColor: colors.field,
    color: colors.text.inverse,
    padding: spacing[3],
    paddingRight: 44,
    borderRadius: radii.sm,
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
    height: 48,
  },
  eyeWrap: {
    position: "absolute",
    right: 12,
    top: 12,
  },
  eyeText: {
    fontSize: 16,
    color: colors.text.muted,
  },
  terms: {
    position: "absolute",
    left: 32,
    right: 32,
    bottom: 34,
    textAlign: "center",
  },
  termsText: {
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
    color: "#B9CBF5",
  },
  termsLink: {
    color: "#B9CBF5",
    textDecorationLine: "underline",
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
