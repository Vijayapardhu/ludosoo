import React from "react";
import { View, Text } from "react-native";
import Svg, { Path } from "react-native-svg";
import { GameBackground } from "../components/GameBackground";
import { palette, useDesignScale } from "../theme";

const PAWN_PATH = "M14 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 16h12l4 16H4z";

const PAWN_COLORS = [palette.red, palette.green, palette.yellow, palette.sky];

export function SplashScreen(): React.ReactNode {
  const { s, artW, artH } = useDesignScale(true);
  const S = (n: number) => n * s;

  return (
    <GameBackground>
      <View style={{ width: artW, height: artH, alignSelf: "center" }}>
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: S(300),
            alignItems: "center",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "center",
              gap: S(8),
              height: S(38),
            }}
          >
            {PAWN_COLORS.map((color) => (
              <Svg key={color} width={S(30)} height={S(38)} viewBox="0 0 28 34">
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
              fontSize: S(64),
              lineHeight: S(70),
              letterSpacing: S(0.5),
              color: palette.goldBright,
              textAlign: "center",
              textShadowColor: palette.goldShadow,
              textShadowOffset: { width: 0, height: S(4) },
              textShadowRadius: 0,
            }}
          >
            LUDOSOO
          </Text>
        </View>

        <View
          style={{
            position: "absolute",
            left: S(95),
            right: S(95),
            top: S(470),
            height: S(14),
            borderRadius: S(7),
            backgroundColor: palette.blueDeep,
            borderWidth: S(2),
            borderColor: palette.gold,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              width: "62%",
              height: "100%",
              backgroundColor: palette.gold,
              borderRadius: S(5),
            }}
          />
        </View>

        <Text
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: S(496),
            textAlign: "center",
            fontFamily: "Nunito_800ExtraBold",
            fontSize: S(13),
            color: palette.textSecondary,
          }}
        >
          Loading...
        </Text>

        <Text
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: S(24),
            textAlign: "center",
            fontFamily: "Nunito_800ExtraBold",
            fontSize: S(12),
            color: palette.textMuted,
          }}
        >
          v1.0.0
        </Text>
      </View>
    </GameBackground>
  );
}
