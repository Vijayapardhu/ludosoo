import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { colors, spacing, radii, typography } from "../theme";
import { GameButton } from "./ui/GameButton";

type Props = {
  uid: string | null;
  fcmToken: string | null;
  wsConnected: boolean;
  children?: React.ReactNode;
};

export function DevPanel({ uid, fcmToken, wsConnected, children }: Props) {
  const [open, setOpen] = useState(false);
  const [taps, setTaps] = useState(0);

  const onVersionTap = () => {
    const next = taps + 1;
    setTaps(next);
    if (next >= 7) {
      setOpen(true);
      setTaps(0);
    }
  };

  return (
    <>
      <TouchableOpacity onPress={onVersionTap} activeOpacity={0.7}>
        <Text style={styles.version}>v1.0.0-dev</Text>
      </TouchableOpacity>
      <Modal visible={open} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.panel}>
            <Text style={styles.title}>Developer Panel</Text>
            <ScrollView style={styles.scroll}>
              <Text style={styles.label}>UID: {uid ?? "—"}</Text>
              <Text style={styles.label}>
                WS: {wsConnected ? "connected" : "disconnected"}
              </Text>
              <Text style={styles.label}>FCM: {fcmToken ?? "—"}</Text>
              {children}
            </ScrollView>
            <GameButton title="Close" onPress={() => setOpen(false)} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  version: {
    ...typography.caption,
    color: colors.text.muted,
    textAlign: "center",
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.bg.overlay,
    justifyContent: "flex-end",
  },
  panel: {
    backgroundColor: colors.bg.elevated,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing[5],
    maxHeight: "70%",
    gap: spacing[3],
  },
  title: { ...typography.h2, color: colors.text.primary },
  scroll: { maxHeight: 300 },
  label: {
    ...typography.small,
    color: colors.text.secondary,
    marginBottom: spacing[1],
  },
});
