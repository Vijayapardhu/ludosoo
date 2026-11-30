import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, spacing, radii } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type Props = { onBack: () => void; onJoin: (roomId: string) => void };

export function JoinRoomScreen({ onBack, onJoin }: Props): React.ReactNode {
  const [code, setCode] = useState("");
  const [pasteFocused, setPasteFocused] = useState(false);

  const digits = code.split("").slice(0, 6);

  const handleDigitPress = (digit: string) => {
    if (code.length < 6) setCode(code + digit);
  };

  const handleBackspace = () => {
    setCode(code.slice(0, -1));
  };

  const handlePaste = () => {
    setPasteFocused(true);
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient colors={["#1D52C9", "#0F2F82"]} style={styles.sheet} />
      <View style={styles.sheetContent}>
        <View style={styles.handle} />
        <Text style={styles.title}>FRIENDS</Text>
        <View style={styles.segControl}>
          <TouchableOpacity
            style={[styles.segBtn, styles.segBtnActive]}
            onPress={handleBackspace}
          >
            <Text style={styles.segBtnText}>Create Room</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.segBtn} onPress={handleBackspace}>
            <Text style={styles.segBtnText}>Join Room</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.label}>Room code</Text>
        <View style={styles.digitRow}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <View
              key={i}
              style={[styles.digit, i < digits.length && styles.digitFilled]}
            >
              {i < digits.length && (
                <Text style={styles.digitText}>{digits[i]}</Text>
              )}
            </View>
          ))}
        </View>
        <Text style={styles.note}>
          Enter the 6-digit code from your friend, or paste it.
        </Text>
        <View style={styles.pasteRow}>
          <TouchableOpacity style={styles.pasteBtn} onPress={handlePaste}>
            <Text style={styles.pasteBtnText}>Paste Code</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={styles.btnJoin}
          onPress={() => code.length === 6 && onJoin(code)}
        >
          <Text style={styles.btnJoinText}>JOIN</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 3,
    borderTopColor: "#F5B82E",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: "#1D52C9",
    paddingTop: 44,
    paddingHorizontal: 16,
    paddingBottom: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
  },
  sheetContent: { flex: 1 },
  handle: {
    position: "absolute",
    top: 8,
    left: SCREEN_WIDTH / 2 - 22,
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#7FA4F5",
  },
  title: {
    position: "absolute",
    top: -19,
    left: SCREEN_WIDTH / 2,
    transform: [{ translateX: -SCREEN_WIDTH / 2 }],
    backgroundColor: "#D7263D",
    color: "#fff",
    paddingHorizontal: 32,
    paddingVertical: 5,
    borderRadius: 6,
    fontFamily: "LilitaOne_400Regular",
    fontSize: 22,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  segControl: {
    flexDirection: "row",
    backgroundColor: "#0A1F57",
    borderRadius: 14,
    padding: 4,
    gap: 4,
    marginTop: 12,
    marginBottom: 14,
  },
  segBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  segBtnActive: {
    backgroundColor: "#F5B82E",
  },
  segBtnText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 18,
    color: "#B9CBF5",
  },
  label: {
    fontSize: 13,
    fontWeight: "800",
    color: "#DCE8FF",
    marginBottom: 6,
  },
  digitRow: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
    marginBottom: 10,
  },
  digit: {
    width: 46,
    height: 58,
    borderRadius: 12,
    backgroundColor: "#F4F7FF",
    borderWidth: 3,
    borderColor: "#7FA4F5",
    alignItems: "center",
    justifyContent: "center",
  },
  digitFilled: {
    borderColor: "#F5B82E",
  },
  digitText: {
    fontFamily: "LilitaOne_400Regular",
    fontWeight: "400",
    fontSize: 20,
    color: "#2B1A00",
  },
  note: {
    fontSize: 12,
    fontWeight: "800",
    color: "#DCE8FF",
    marginBottom: 14,
  },
  pasteRow: {
    marginTop: 14,
  },
  pasteBtn: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    borderRadius: 12,
    backgroundColor: "#173F9E",
    borderWidth: 2,
    borderColor: "#7FA4F5",
    justifyContent: "center",
    paddingHorizontal: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  pasteBtnText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 17,
    color: "#fff",
  },
  btnJoin: {
    width: "100%",
    height: 56,
    marginTop: 18,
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
  btnJoinText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    letterSpacing: 0.5,
    color: "#2B1A00",
  },
});
