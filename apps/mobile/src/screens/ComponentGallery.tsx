import React, { useState } from "react";
import { ScrollView, View, Text, StyleSheet } from "react-native";
import { colors, spacing, radii, typography } from "../theme";
import { GameButton } from "../components/ui/GameButton";
import { Card } from "../components/ui/Card";
import { Avatar } from "../components/ui/Avatar";
import { Loader } from "../components/ui/Loader";
import { Toast } from "../components/ui/Toast";
import { TextField } from "../components/ui/TextField";

export function ComponentGallery() {
  const [toast, setToast] = useState(false);
  const [text, setText] = useState("");
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Component Gallery</Text>
      <Card>
        <Text style={styles.h}>GameButton</Text>
        <GameButton title="Primary" onPress={() => setToast(true)} />
        <GameButton title="Secondary" variant="secondary" />
        <GameButton title="Danger" variant="danger" />
        <GameButton title="Ghost" variant="ghost" />
        <GameButton title="Loading" loading />
        <GameButton title="Disabled" disabled />
      </Card>
      <Card>
        <Text style={styles.h}>Avatar</Text>
        <View style={styles.row}>
          {Array.from({ length: 8 }).map((_, i) => (
            <Avatar key={i} index={i} size={40} />
          ))}
        </View>
      </Card>
      <Card>
        <Text style={styles.h}>TextField</Text>
        <TextField
          label="Name"
          value={text}
          onChangeText={setText}
          placeholder="Enter name"
        />
        <TextField
          label="Email"
          value=""
          onChangeText={() => {}}
          error="Invalid email"
        />
      </Card>
      <Card>
        <Text style={styles.h}>Loader</Text>
        <Loader label="Loading..." />
      </Card>
      <Toast
        message="Saved!"
        kind="success"
        visible={toast}
        onHide={() => setToast(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.base },
  content: { padding: spacing[4], gap: spacing[4] },
  title: {
    ...typography.h1,
    color: colors.text.primary,
    marginBottom: spacing[2],
  },
  h: { ...typography.h3, color: colors.text.primary, marginBottom: spacing[2] },
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing[2] },
});
