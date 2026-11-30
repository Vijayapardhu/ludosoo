import React, { useState } from "react";
import { View, Text, StyleSheet, Dimensions, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path, Polyline } from "react-native-svg";
import { colors } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const HEART_PATH =
  "M12 21s-8-5-9.5-10A5 5 0 0 1 12 7a5 5 0 0 1 9.5 4C20 16 12 21 12 21z";
const FAIRNESS_PATH1 = "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z";
const FAIRNESS_PATH2 = "M8.5 12l2.5 2.5L16 9.5";
const TEAM_PATH1 = "M2 20c0-4 3-6 6-6s6 2 6 6M12 20c0-4 3-6 6-6s4 2 4 6";

type Slide = {
  title: string;
  desc: string;
  icon: "heart" | "fairness" | "team";
  cta: string;
};

const SLIDES: Slide[] = [
  {
    title: "PLAY WITH FRIENDS",
    desc: "Create a private room, share the code, and play with up to 6 people.",
    icon: "heart",
    cta: "NEXT",
  },
  {
    title: "DICE YOU CAN VERIFY",
    desc: "Every roll comes from the server. Check the fairness report after each match.",
    icon: "fairness",
    cta: "NEXT",
  },
  {
    title: "TEAM UP",
    desc: "Join forces in 2v2 and 3v3 matches. Your team wins when all its tokens get home.",
    icon: "team",
    cta: "GET STARTED",
  },
];

function SlideIcon({ icon }: { icon: string }) {
  if (icon === "heart") {
    return (
      <Svg
        width="120"
        height="120"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth={1.5}
      >
        <Path d={HEART_PATH} />
      </Svg>
    );
  }
  if (icon === "fairness") {
    return (
      <Svg
        width="120"
        height="120"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth={1.5}
      >
        <Path d={FAIRNESS_PATH1} />
        <Path d={FAIRNESS_PATH2} />
      </Svg>
    );
  }
  return (
    <Svg
      width="120"
      height="120"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#fff"
      strokeWidth={1.5}
    >
      <Circle cx="8" cy="8" r="3" />
      <Circle cx="16" cy="8" r="3" />
      <Path d={TEAM_PATH1} />
    </Svg>
  );
}

type Props = { onComplete: () => void };

export function OnboardingScreen({ onComplete }: Props): React.ReactNode {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#2A62D6", "#123C9C", "#0A2159"]}
        start={{ x: 0.25, y: 0.05 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Pressable style={styles.skip} onPress={onComplete}>
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>

      <View style={styles.iconWrap}>
        <SlideIcon icon={slide.icon} />
      </View>

      <Text style={styles.title}>{slide.title}</Text>
      <Text style={styles.desc}>{slide.desc}</Text>

      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>

      <Pressable
        style={[styles.cta, isLast && styles.ctaLast]}
        onPress={isLast ? onComplete : () => setIndex(index + 1)}
      >
        <Text style={styles.ctaText}>{slide.cta}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  skip: {
    position: "absolute",
    top: 24,
    right: 20,
    padding: 10,
  },
  skipText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#DCE8FF",
  },
  iconWrap: {
    position: "absolute",
    left: SCREEN_WIDTH * 0.218, // 85px on 390px width
    top: 150,
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 5,
    borderColor: "#F5B82E",
    backgroundColor: "#173F9E",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  title: {
    position: "absolute",
    left: 24,
    right: 24,
    top: 420,
    textAlign: "center",
    fontFamily: "LilitaOne_400Regular",
    fontSize: 34,
    lineHeight: 38,
    color: "#FFD34D",
    textShadowColor: "#7A4A00",
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 0,
  },
  desc: {
    position: "absolute",
    left: 32,
    right: 32,
    top: 518,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 23,
    color: "#DCE8FF",
  },
  dots: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 620,
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#5C79C4" },
  dotActive: { backgroundColor: "#F5B82E", width: 26, borderRadius: 5 },
  cta: {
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
  ctaLast: {
    backgroundColor: "#E59A0B",
    borderColor: "#fff3c4",
  },
  ctaText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 24,
    letterSpacing: 0.5,
    color: "#2B1A00",
  },
});
