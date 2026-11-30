import React, { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import { GameBackground } from "../components/GameBackground";
import { palette, useDesignScale } from "../theme";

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

function SlideIcon({ icon, size }: { icon: Slide["icon"]; size: number }) {
  if (icon === "heart") {
    return (
      <Svg
        width={size}
        height={size}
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
        width={size}
        height={size}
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
      width={size}
      height={size}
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
  const { s, artW, artH } = useDesignScale(true);
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index] ?? SLIDES[0];
  const isLast = index === SLIDES.length - 1;
  const S = (n: number) => n * s;

  if (!slide) return null;

  return (
    <GameBackground>
      <View style={{ width: artW, height: artH, alignSelf: "center" }}>
        <Pressable
          style={{
            position: "absolute",
            top: S(24),
            right: S(20),
            padding: S(10),
          }}
          onPress={onComplete}
        >
          <Text
            style={{
              fontFamily: "Nunito_800ExtraBold",
              fontSize: S(16),
              color: palette.textSecondary,
            }}
          >
            Skip
          </Text>
        </Pressable>

        <LinearGradient
          colors={["#3B78F0", palette.blueDark]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={{
            position: "absolute",
            left: S(85),
            top: S(150),
            width: S(220),
            height: S(220),
            borderRadius: S(110),
            borderWidth: S(5),
            borderColor: palette.gold,
            alignItems: "center",
            justifyContent: "center",
            shadowColor: palette.blueShadow,
            shadowOffset: { width: 0, height: S(8) },
            shadowOpacity: 1,
            shadowRadius: 0,
            elevation: 6,
          }}
        >
          <SlideIcon icon={slide.icon} size={S(120)} />
        </LinearGradient>

        <Text
          style={{
            position: "absolute",
            left: S(24),
            right: S(24),
            top: S(420),
            textAlign: "center",
            fontFamily: "LilitaOne_400Regular",
            fontSize: S(34),
            lineHeight: S(38),
            letterSpacing: S(0.5),
            color: palette.goldBright,
            textShadowColor: palette.goldShadow,
            textShadowOffset: { width: 0, height: S(3) },
            textShadowRadius: 0,
          }}
        >
          {slide.title}
        </Text>

        <Text
          style={{
            position: "absolute",
            left: S(32),
            right: S(32),
            top: S(518),
            textAlign: "center",
            fontFamily: "Nunito_700Bold",
            fontSize: S(16),
            lineHeight: S(23),
            color: palette.textSecondary,
          }}
        >
          {slide.desc}
        </Text>

        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: S(620),
            flexDirection: "row",
            justifyContent: "center",
            gap: S(8),
          }}
        >
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={
                i === index
                  ? {
                      width: S(26),
                      height: S(10),
                      borderRadius: S(5),
                      backgroundColor: palette.gold,
                    }
                  : {
                      width: S(10),
                      height: S(10),
                      borderRadius: S(5),
                      backgroundColor: "#5C79C4",
                    }
              }
            />
          ))}
        </View>

        <Pressable
          style={{
            position: "absolute",
            left: S(24),
            right: S(24),
            bottom: S(40),
            height: S(56),
            borderRadius: S(14),
            borderWidth: S(3),
            borderColor: palette.goldBorder,
            overflow: "hidden",
            shadowColor: palette.goldShadow,
            shadowOffset: { width: 0, height: S(4) },
            shadowOpacity: 1,
            shadowRadius: 0,
            elevation: 5,
          }}
          onPress={isLast ? onComplete : () => setIndex(index + 1)}
        >
          <LinearGradient
            colors={[palette.goldBright, palette.goldDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={{
              flex: 1,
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
              {slide.cta}
            </Text>
          </LinearGradient>
        </Pressable>
      </View>
    </GameBackground>
  );
}
