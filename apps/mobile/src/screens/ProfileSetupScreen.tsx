import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { useAuth } from "../auth/AuthContext";
import { colors, spacing, typography } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const PAWN_PATH = "M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z";

const AVATAR_COLORS = [
  "#E85D3A",
  "#2BA3F5",
  "#22A858",
  "#9B5DE5",
  "#F15BB5",
  "#FFB400",
  "#00BBF9",
  "#E53946",
  "#06A77D",
  "#F77F00",
  "#5C6BC0",
  "#8D6E63",
];

type Props = { onComplete: () => void };

export function ProfileSetupScreen({ onComplete }: Props): React.ReactNode {
  const { signInGuest } = useAuth();
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [name, setName] = useState("");

  const handleContinue = async () => {
    if (!name.trim()) return;
    onComplete();
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Text style={styles.title}>CHOOSE YOUR LOOK</Text>

      <View style={styles.avatarGrid}>
        {AVATAR_COLORS.map((color, i) => (
          <TouchableOpacity
            key={i}
            style={[
              styles.avatarBtn,
              i === avatarIndex && styles.avatarSelected,
            ]}
            onPress={() => setAvatarIndex(i)}
          >
            <Svg width={34} height={42} viewBox="0 0 28 34">
              <Path d={PAWN_PATH} fill="#fff" />
            </Svg>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.nameWrap}>
        <Text style={styles.nameLabel}>Display name</Text>
        <TextInput
          placeholder="Enter a name"
          value={name}
          onChangeText={setName}
          style={styles.nameInput}
          placeholderTextColor={colors.text.muted}
          autoCapitalize="words"
          maxLength={16}
        />
        <Text style={styles.nameHint}>
          3-16 characters. Letters, numbers and spaces.
        </Text>
      </View>

      <TouchableOpacity style={styles.btnContinue} onPress={handleContinue}>
        <Text style={styles.btnContinueText}>CONTINUE</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  title: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 56,
    textAlign: "center",
    fontFamily: "LilitaOne_400Regular",
    fontSize: 34,
    color: "#FFD34D",
    textShadowColor: "#7A4A00",
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 0,
  },
  avatarGrid: {
    position: "absolute",
    left: 24,
    right: 24,
    top: 130,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 16,
    height: 280,
  },
  avatarBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#E85D3A",
    borderWidth: 3,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarSelected: {
    borderColor: "#F5B82E",
  },
  nameWrap: {
    position: "absolute",
    left: 24,
    right: 24,
    top: 454,
  },
  nameLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#DCE8FF",
    marginBottom: 6,
  },
  nameInput: {
    height: 46,
    borderRadius: 12,
    backgroundColor: "#F4F7FF",
    color: "#4A5A80",
    paddingHorizontal: 12,
    fontWeight: "800",
    fontSize: 15,
    borderWidth: 3,
    borderColor: "#F5B82E",
  },
  nameHint: {
    fontSize: 12,
    fontWeight: "800",
    color: "#DCE8FF",
    marginTop: 8,
  },
  btnContinue: {
    position: "absolute",
    left: 24,
    right: 24,
    bottom: 40,
    height: 56,
    borderRadius: 14,
    backgroundColor: "#E59A0B",
    borderWidth: 3,
    borderColor: "#fff3c4",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  btnContinueText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    letterSpacing: 0.5,
    color: "#2B1A00",
  },
});
