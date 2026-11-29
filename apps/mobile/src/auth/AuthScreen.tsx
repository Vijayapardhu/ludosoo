/**
 * Minimal auth screen scaffold (Sprint 2.1). NOT verified on device. Styling/nav Sprint 4.
 * Permanent providers enabled in Firebase console: Email/Password + Google. Guest needs Anonymous enabled.
 */
import React, { useState } from "react";
import { View, Text, TextInput, Button } from "react-native";
import { useAuth } from "./AuthContext";

export function AuthScreen(): React.JSX.Element {
  const {
    initializing,
    user,
    isGuest,
    fcmToken,
    registerForRemoteNotifications,
    signInEmail,
    signUpEmail,
    signInGoogle,
    signInGuest,
    linkGuestWithEmail,
    signOut,
  } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (initializing) return <Text>Loading…</Text>;

  const wrap = async (fn: () => Promise<void>) => {
    try {
      setError(null);
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <View style={{ padding: 16, gap: 8 }}>
      <Text>
        {user
          ? isGuest
            ? `Guest (${user.uid})`
            : `Signed in: ${user.email ?? user.uid}`
          : "Not signed in"}
      </Text>
      {fcmToken ? (
        <Text
          style={{ fontSize: 10, color: "#666", marginBottom: 4 }}
        >{`FCM: ${fcmToken}`}</Text>
      ) : null}
      {error ? <Text style={{ color: "red" }}>{error}</Text> : null}
      <TextInput
        placeholder="email"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        placeholder="password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <Button
        title="Sign in"
        onPress={() => void wrap(() => signInEmail(email, password))}
      />
      <Button
        title="Sign up"
        onPress={() => void wrap(() => signUpEmail(email, password))}
      />
      <Button
        title="Continue with Google"
        onPress={() => void wrap(() => signInGoogle())}
      />
      <Button
        title="Continue as guest"
        onPress={() => void wrap(() => signInGuest())}
      />
      <Button
        title="Register FCM"
        onPress={() => registerForRemoteNotifications().catch(() => {})}
      />
      {isGuest ? (
        <Button
          title="Link email"
          onPress={() => void wrap(() => linkGuestWithEmail(email, password))}
        />
      ) : null}
      {user ? (
        <Button title="Sign out" onPress={() => void wrap(() => signOut())} />
      ) : null}
    </View>
  );
}
