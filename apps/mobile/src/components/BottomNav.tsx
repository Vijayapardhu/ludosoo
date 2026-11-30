import React from "react";
import { View, Text, TouchableOpacity, Platform } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { palette, useDesignScale } from "../theme";

type Tab = "home" | "friends" | "profile";

type Props = {
  active: Tab;
  onHome?: () => void;
  onFriends?: () => void;
  onProfile?: () => void;
  artW?: number;
  tabBarHeight?: number;
  showToast?: (message: string, type?: string) => void;
};

function TabIcon({
  tab,
  size,
  active,
}: {
  tab: Tab;
  size: number;
  active: boolean;
}) {
  const stroke = active ? palette.gold : palette.textMuted;
  if (tab === "home") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={stroke}
        strokeWidth={2}
      >
        <Path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
      </Svg>
    );
  }
  if (tab === "friends") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={stroke}
        strokeWidth={2}
      >
        <Circle cx="9" cy="8" r="3" />
        <Circle cx="17" cy="9" r="2.5" />
        <Path d="M3 20c0-4 3-6 6-6s6 2 6 6M15 14c3 0 6 1 6 5" />
      </Svg>
    );
  }
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={2}
    >
      <Circle cx="12" cy="8" r="4" />
      <Path d="M4 21c0-5 4-7 8-7s8 2 8 7" />
    </Svg>
  );
}

export function BottomNav({
  active,
  onHome,
  onFriends,
  onProfile,
  artW,
  tabBarHeight,
  showToast,
}: Props): React.ReactNode {
  const { artW: defaultArtW, s } = useDesignScale();
  const width = artW ?? defaultArtW;
  const height = tabBarHeight ?? s * 70;
  const S = (n: number) => s * n;

  const tabs = [
    { key: "friends" as const, label: "Friends", onPress: onFriends },
    { key: "home" as const, label: "Home", onPress: onHome },
    { key: "profile" as const, label: "Profile", onPress: onProfile },
  ];

  return (
    <View
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height,
        backgroundColor: palette.blueDeep,
        borderTopWidth: S(3),
        borderTopColor: palette.gold,
        paddingBottom: S(Platform.OS === "android" ? 14 : 8),
      }}
    >
      <View
        style={{ width, alignSelf: "center", flex: 1, flexDirection: "row" }}
      >
        {tabs.map((tab) => {
          const isActive = tab.key === active;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.8}
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                gap: S(3),
              }}
              onPress={
                tab.onPress ??
                (() => showToast?.(`${tab.label} is coming soon`, "info"))
              }
            >
              <TabIcon tab={tab.key} size={S(28)} active={isActive} />
              <Text
                style={{
                  fontFamily: "Nunito_800ExtraBold",
                  fontSize: S(12),
                  color: isActive ? palette.gold : palette.textMuted,
                }}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
