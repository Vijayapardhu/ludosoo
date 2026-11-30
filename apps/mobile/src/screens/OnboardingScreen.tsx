import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path, Circle, Rect } from "react-native-svg";
import { colors, spacing, typography } from "../theme";

type Slide = {
  title: string;
  subtitle: string;
  color: string;
  icon: React.ReactNode;
};

const SLIDES: Slide[] = [
  {
    title: "Fair dice",
    subtitle: "Every roll is server-authoritative and verifiable.",
    color: colors.blue,
    icon: (
      <Svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2}>
        <Rect x="3" y="3" width="18" height="18" rx="2" />
        <Circle cx="6" cy="6" r="1.5" fill="#fff" />
        <Circle cx="12" cy="12" r="1.5" fill="#fff" />
        <Circle cx="18" cy="18" r="1.5" fill="#fff" />
      </Svg>
    ),
  },
  {
    title: "Real strategy",
    subtitle: "Capture, safe squares, and exact-finish home path.",
    color: colors.gold,
    icon: (
      <Svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2}>
        <Circle cx="12" cy="12" r="9" />
        <Path d="M3 12h18M12 3v18" />
      </Svg>
    ),
  },
  {
    title: "Private rooms",
    subtitle: "Create 6-digit rooms and play with friends.",
    color: colors.red,
    icon: (
      <Svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2}>
        <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <Circle cx="9" cy="7" r="4" />
        <Path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <Path d="M16 3.13A4 4 0 0 1 13 7v-2a4 4 0 0 1 4-4v2" />
      </Svg>
    ),
  },
];

export function OnboardingScreen({
  onComplete,
}: {
  onComplete: () => void;
}): React.JSX.Element {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];

  const next = () => {
    if (index < SLIDES.length - 1) {
      setIndex(index + 1);
    } else {
      onComplete();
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
        <View style={styles.slideContainer}>
          <View style={styles.iconWrap}>
            <View style={[styles.iconBg, { backgroundColor: slide.color }]}>
              {slide.icon}
            </View>
          </View>
          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.subtitle}>{slide.subtitle}</Text>
        </View>

        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === index && { backgroundColor: colors.gold },
              ]}
            />
          ))}
        </View>

        <View style={styles.bottom}>
          {index < SLIDES.length - 1 ? (
            <TouchableOpacity style={styles.skip} onPress={onComplete}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={[styles.next, { backgroundColor: colors.gold }]}
            onPress={next}
          >
            <Text style={styles.nextText}>
              {index === SLIDES.length - 1 ? "Get Started" : "Next"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing[5],
  },
  slideContainer: {
    alignItems: "center",
    gap: spacing[4],
  },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[2],
  },
  iconBg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 34,
    color: colors.text.primary,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "Nunito_700Bold",
    fontSize: 15,
    color: colors.text.secondary,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: spacing[3],
  },
  dots: {
    flexDirection: "row",
    gap: spacing[1],
    marginVertical: spacing[3],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.text.disabled,
  },
  bottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100",
    paddingHorizontal: spacing[5],
    paddingBottom: spacing[3],
  },
  skip: {
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
  },
  skipText: {
    fontFamily: "Nunito_700Bold",
    fontSize: 14,
    color: colors.text.muted,
  },
  next: {
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[6],
    borderRadius: 12,
    alignItems: "center",
  },
  nextText: {
    fontFamily: "LilitaOne_400Regular",
    fontSize: 17,
    color: colors.text.inverse,
  },
});
