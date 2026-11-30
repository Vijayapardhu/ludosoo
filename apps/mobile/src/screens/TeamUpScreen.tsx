import React from "react";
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

type Props = { onBack: () => void };

export function TeamUpScreen({ onBack }: Props): React.ReactNode {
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
        <Text style={styles.title}>TEAM UP</Text>
        <TouchableOpacity style={styles.optionSelected} onPress={() => {}}>
          <Text style={styles.optionTitle}>2 Friends + 2 Online</Text>
          <Text style={styles.optionDesc}>
            You and one friend team up against two online players.
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.option} onPress={() => {}}>
          <Text style={styles.optionTitle}>4 Friends</Text>
          <Text style={styles.optionDesc}>
            Private 2v2 room. Invite three friends.
          </Text>
        </TouchableOpacity>
        <Text style={styles.note}>
          All team tokens must reach home to win. Teammates alternate turns with
          opponents.
        </Text>
        <TouchableOpacity style={styles.btnContinue} onPress={() => {}}>
          <Text style={styles.btnContinueText}>CONTINUE</Text>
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
  optionSelected: {
    borderWidth: 2,
    borderColor: "#F5B82E",
    borderRadius: 14,
    backgroundColor: "#183F9C",
    padding: 12,
    marginTop: 12,
    marginBottom: 10,
  },
  option: {
    borderWidth: 2,
    borderColor: "#7FA4F5",
    borderRadius: 14,
    backgroundColor: "#10307F",
    padding: 12,
    marginBottom: 10,
  },
  optionTitle: {
    fontFamily: "LilitaOne_400Regular",
    fontWeight: "400",
    fontSize: 20,
    color: "#fff",
    marginBottom: 4,
  },
  optionDesc: {
    fontSize: 13,
    fontWeight: "800",
    color: "#DCE8FF",
  },
  note: {
    fontSize: 12,
    fontWeight: "800",
    color: "#DCE8FF",
    marginTop: 10,
  },
  btnContinue: {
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
  btnContinueText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    letterSpacing: 0.5,
    color: "#2B1A00",
  },
});
