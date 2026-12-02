import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { palette } from "../../theme";

export type DialogAction = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "cancel" | "danger";
};

type Props = {
  visible: boolean;
  title: string;
  message?: string;
  actions: DialogAction[];
  onDismiss: () => void;
  scale?: number;
};

/**
 * In-app dialog. Replaces the platform Alert with a themed, animated sheet that
 * slides up from the bottom, closes on backdrop tap, and honours the Android
 * back button. Never renders native system alert chrome.
 */
export function GameDialog({
  visible,
  title,
  message,
  actions,
  onDismiss,
  scale = 1,
}: Props) {
  const s = scale;
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [anim, visible]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [36 * s, 0],
  });

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <View style={styles.root}>
        <Pressable
          style={styles.backdrop}
          onPress={onDismiss}
          accessibilityLabel="Dismiss dialog"
        />
        <Animated.View
          style={[
            styles.card,
            {
              borderRadius: 22 * s,
              padding: 22 * s,
              marginHorizontal: 20 * s,
              opacity: anim,
              transform: [{ translateY }],
            },
          ]}
        >
          <View
            style={[
              styles.handle,
              { width: 42 * s, height: 4 * s, marginBottom: 16 * s },
            ]}
          />
          <Text style={[styles.title, { fontSize: 20 * s }]}>{title}</Text>
          {message ? (
            <Text
              style={[styles.message, { fontSize: 14 * s, marginTop: 8 * s }]}
            >
              {message}
            </Text>
          ) : null}
          <View style={[styles.actionRow, { marginTop: 20 * s, gap: 10 * s }]}>
            {actions.map((action) => {
              const variant = action.variant ?? "primary";
              const background =
                variant === "primary"
                  ? palette.gold
                  : variant === "danger"
                    ? "#E53946"
                    : "#172B52";
              const color = variant === "cancel" ? "#C9D6F0" : "#101B33";
              return (
                <Pressable
                  key={action.label}
                  onPress={action.onPress}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.action,
                    {
                      borderRadius: 14 * s,
                      paddingVertical: 13 * s,
                      backgroundColor: background,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.actionText,
                      {
                        color: variant === "danger" ? "#FFFFFF" : color,
                        fontSize: 15 * s,
                      },
                    ]}
                  >
                    {action.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
    paddingBottom: 28,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(3, 8, 20, 0.72)",
  },
  card: {
    backgroundColor: "#0B1B3C",
    borderWidth: 1.5,
    borderColor: "#26406F",
    alignItems: "stretch",
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 18,
  },
  handle: {
    alignSelf: "center",
    borderRadius: 2,
    backgroundColor: "#2C4573",
  },
  title: {
    color: "#FFFFFF",
    fontFamily: "Nunito_800ExtraBold",
    letterSpacing: 0.3,
  },
  message: {
    color: "#AFC2E4",
    fontFamily: "Nunito_700Bold",
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: "row",
  },
  action: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: {
    fontFamily: "Nunito_800ExtraBold",
    letterSpacing: 0.4,
  },
});
