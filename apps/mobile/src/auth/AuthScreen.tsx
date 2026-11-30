import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { Toast } from "../components/ui/Toast";
import { GameInput } from "../components/ui/GameInput";
import { GameBackground } from "../components/GameBackground";
import { palette, useDesignScale } from "../theme";

const PAWN_PATH = "M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z";
const PAWN_COLORS = [palette.red, palette.green, palette.yellow, palette.sky];

type Mode = "login" | "register";

export function LoginScreen(): React.ReactNode {
  const {
    initializing,
    signInEmail,
    signUpEmail,
    signInGoogle,
    signInGuest,
    linkGuestWithEmail,
    isGuest,
  } = useAuth();
  const { s, artW } = useDesignScale(true);
  const S = (n: number) => n * s;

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

  return (
    <GameBackground>
      {toast && (
        <Toast
          message={toast.message}
          kind={toast.kind}
          visible
          onHide={() => setToast(null)}
        />
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            width: artW,
            alignSelf: "center",
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ paddingTop: S(110), alignItems: "center" }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "center",
                gap: S(8),
              }}
            >
              {PAWN_COLORS.map((color) => (
                <Svg
                  key={color}
                  width={S(30)}
                  height={S(38)}
                  viewBox="0 0 28 34"
                >
                  <Path
                    d={PAWN_PATH}
                    fill={color}
                    stroke="#fff"
                    strokeWidth={2}
                  />
                </Svg>
              ))}
            </View>
            <Text
              style={{
                fontFamily: "LilitaOne_400Regular",
                fontSize: S(54),
                lineHeight: S(60),
                letterSpacing: S(0.5),
                color: palette.goldBright,
                textShadowColor: "#7A4A00",
                textShadowOffset: { width: 0, height: S(4) },
                textShadowRadius: 0,
              }}
            >
              LUDOSOO
            </Text>
          </View>

          <View style={{ marginTop: S(193), paddingHorizontal: S(24) }}>
            {/* Continue with Google */}
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => void wrap(() => signInGoogle())}
              style={{
                height: S(56),
                borderRadius: S(14),
                backgroundColor: "#fff",
                borderWidth: S(3),
                borderColor: "#fff",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: S(8),
                shadowColor: "#8C97B5",
                shadowOffset: { width: 0, height: S(4) },
                shadowOpacity: 1,
                shadowRadius: 0,
                elevation: 5,
              }}
            >
              <View
                style={{
                  width: S(28),
                  height: S(28),
                  borderRadius: S(14),
                  backgroundColor: palette.blue,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: "Nunito_800ExtraBold",
                    fontSize: S(18),
                    color: "#fff",
                  }}
                >
                  G
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: "LilitaOne_400Regular",
                  fontSize: S(24),
                  letterSpacing: S(0.5),
                  color: "#10307F",
                }}
              >
                Continue with Google
              </Text>
            </TouchableOpacity>

            {/* Continue as Guest */}
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => void wrap(() => signInGuest())}
              style={{ marginTop: S(16) }}
            >
              <LinearGradient
                colors={[palette.blue, palette.blueDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={{
                  height: S(56),
                  borderRadius: S(14),
                  borderWidth: S(2),
                  borderColor: "#7FA4F5",
                  alignItems: "center",
                  justifyContent: "center",
                  shadowColor: "#0B2670",
                  shadowOffset: { width: 0, height: S(4) },
                  shadowOpacity: 1,
                  shadowRadius: 0,
                  elevation: 5,
                }}
              >
                <Text
                  style={{
                    fontFamily: "LilitaOne_400Regular",
                    fontSize: S(24),
                    letterSpacing: S(0.5),
                    color: "#fff",
                  }}
                >
                  Continue as Guest
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* Divider */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: S(10),
                marginVertical: S(22),
              }}
            >
              <View
                style={{ flex: 1, height: S(2), backgroundColor: "#4F7BE0" }}
              />
              <Text
                style={{
                  fontFamily: "Nunito_800ExtraBold",
                  fontSize: S(13),
                  color: palette.textMuted,
                }}
              >
                or
              </Text>
              <View
                style={{ flex: 1, height: S(2), backgroundColor: "#4F7BE0" }}
              />
            </View>

            {/* Use email */}
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setShowEmailPass((v) => !v)}
            >
              <LinearGradient
                colors={[palette.blue, palette.blueDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={{
                  height: S(48),
                  borderRadius: S(14),
                  borderWidth: S(2),
                  borderColor: "#7FA4F5",
                  alignItems: "center",
                  justifyContent: "center",
                  shadowColor: "#0B2670",
                  shadowOffset: { width: 0, height: S(4) },
                  shadowOpacity: 1,
                  shadowRadius: 0,
                  elevation: 4,
                }}
              >
                <Text
                  style={{
                    fontFamily: "LilitaOne_400Regular",
                    fontSize: S(19),
                    letterSpacing: S(0.5),
                    color: "#fff",
                  }}
                >
                  {showEmailPass ? "Hide email" : "Use email"}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            {showEmailPass ? (
              <LinearGradient
                colors={[palette.cardTop, palette.cardBottom]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={{
                  marginTop: S(22),
                  borderRadius: S(22),
                  borderWidth: S(3),
                  borderColor: palette.gold,
                  padding: S(16),
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: S(8) },
                  shadowOpacity: 0.4,
                  shadowRadius: S(18),
                  elevation: 8,
                }}
              >
                <View style={{ flexDirection: "row", marginBottom: S(14) }}>
                  {(["login", "register"] as const).map((m) => {
                    const active = mode === m;
                    return (
                      <TouchableOpacity
                        key={m}
                        onPress={() => setMode(m)}
                        style={{
                          flex: 1,
                          paddingVertical: S(8),
                          alignItems: "center",
                          borderBottomWidth: S(3),
                          borderBottomColor: active
                            ? palette.gold
                            : "rgba(255,255,255,0.2)",
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: "Nunito_800ExtraBold",
                            fontSize: S(15),
                            color: active
                              ? palette.textPrimary
                              : palette.textMuted,
                          }}
                        >
                          {m === "login" ? "Log In" : "Register"}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={{ gap: S(12) }}>
                  <GameInput
                    scale={s}
                    placeholder="Email"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    value={email}
                    onChangeText={setEmail}
                  />

                  <GameInput
                    scale={s}
                    placeholder="Password"
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    rightSlot={
                      <TouchableOpacity
                        onPress={() => setShowPassword((v) => !v)}
                      >
                        <Text
                          style={{
                            fontFamily: "Nunito_800ExtraBold",
                            fontSize: S(12),
                            color: palette.textInverse,
                          }}
                        >
                          {showPassword ? "Hide" : "Show"}
                        </Text>
                      </TouchableOpacity>
                    }
                  />

                  {!isLogin ? (
                    <GameInput
                      scale={s}
                      placeholder="Confirm password"
                      secureTextEntry={!showConfirmPassword}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      rightSlot={
                        <TouchableOpacity
                          onPress={() => setShowConfirmPassword((v) => !v)}
                        >
                          <Text
                            style={{
                              fontFamily: "Nunito_800ExtraBold",
                              fontSize: S(12),
                              color: palette.textInverse,
                            }}
                          >
                            {showConfirmPassword ? "Hide" : "Show"}
                          </Text>
                        </TouchableOpacity>
                      }
                    />
                  ) : null}
                </View>

                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() =>
                    void wrap(() =>
                      isLogin
                        ? signInEmail(email, password)
                        : signUpEmail(email, password),
                    )
                  }
                  style={{ marginTop: S(16) }}
                >
                  <LinearGradient
                    colors={[palette.blue, palette.blueDark]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={{
                      height: S(48),
                      borderRadius: S(14),
                      borderWidth: S(2),
                      borderColor: "#7FA4F5",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "LilitaOne_400Regular",
                        fontSize: S(19),
                        letterSpacing: S(0.5),
                        color: "#fff",
                      }}
                    >
                      {isLogin ? "Sign in" : "Sign up"}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>

                {!isLogin && isGuest ? (
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() =>
                      void wrap(() => linkGuestWithEmail(email, password))
                    }
                    style={{ marginTop: S(10) }}
                  >
                    <LinearGradient
                      colors={[palette.goldBright, palette.goldDark]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={{
                        height: S(56),
                        borderRadius: S(14),
                        borderWidth: S(3),
                        borderColor: palette.goldBorder,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "LilitaOne_400Regular",
                          fontSize: S(24),
                          letterSpacing: S(0.5),
                          color: palette.goldText,
                        }}
                      >
                        Link guest account
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                ) : null}
              </LinearGradient>
            ) : null}
          </View>

          <View style={{ flex: 1, minHeight: S(24) }} />

          <Text
            style={{
              marginHorizontal: S(32),
              marginBottom: S(34),
              textAlign: "center",
              fontFamily: "Nunito_700Bold",
              fontSize: S(12),
              lineHeight: S(17),
              color: palette.textMuted,
            }}
          >
            By continuing you accept the{" "}
            <Text style={{ textDecorationLine: "underline" }}>Terms</Text> and{" "}
            <Text style={{ textDecorationLine: "underline" }}>
              Privacy Policy
            </Text>
            .
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </GameBackground>
  );
}
