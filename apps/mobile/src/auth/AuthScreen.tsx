import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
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

type Props = {
  onEmailAuth?: () => void;
};

export function LoginScreen({ onEmailAuth }: Props): React.ReactNode {
  const { initializing, signInGoogle, signInGuest } = useAuth();
  const { s, artW } = useDesignScale(true);
  const S = (n: number) => n * s;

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
        <View style={{ alignItems: "center" }}>
          <View style={{ paddingTop: S(60), alignItems: "center" }}>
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

          <Image
            source={require("../../assets/login-character.png")}
            style={{
              width: S(300),
              height: S(300),
              marginTop: S(20),
              alignSelf: "center",
              resizeMode: "contain",
            }}
          />

          <View style={{ marginTop: S(40), width: artW, alignSelf: "center" }}>
            {/* Continue with Google */}
            <TouchableOpacity
              activeOpacity={0.9}
              disabled={!onEmailAuth}
              onPress={() => void wrap(() => signInGoogle())}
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
                  gap: S(8),
                  paddingHorizontal: S(20),
                  shadowColor: "#0B2670",
                  shadowOffset: { width: 0, height: S(4) },
                  shadowOpacity: 1,
                  shadowRadius: 0,
                  elevation: 4,
                  opacity: onEmailAuth ? 1 : 0.5,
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
                    fontSize: S(19),
                    letterSpacing: S(0.5),
                    color: "#fff",
                  }}
                >
                  Continue with Google
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* Continue as Guest */}
            <TouchableOpacity
              activeOpacity={0.9}
              style={{ marginTop: S(16) }}
              onPress={() => void wrap(() => signInGuest())}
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
                  paddingHorizontal: S(20),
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

            {/* Use email -> dedicated page */}
            <TouchableOpacity
              activeOpacity={0.9}
              disabled={!onEmailAuth}
              onPress={() => void onEmailAuth?.()}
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
                  paddingHorizontal: S(20),
                  shadowColor: "#0B2670",
                  shadowOffset: { width: 0, height: S(4) },
                  shadowOpacity: 1,
                  shadowRadius: 0,
                  elevation: 4,
                  opacity: onEmailAuth ? 1 : 0.5,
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
                  Use email
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <Text
            style={{
              marginHorizontal: S(32),
              marginTop: S(20),
              marginBottom: S(16),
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
        </View>
      </KeyboardAvoidingView>
    </GameBackground>
  );
}
