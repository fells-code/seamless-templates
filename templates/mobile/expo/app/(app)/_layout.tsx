import { useAuth } from "@seamless-auth/react-native";
import { Redirect, Stack } from "expo-router";
import React from "react";
import { ActivityIndicator } from "react-native";

import { Screen } from "@/ui";

// Nothing protected renders until the session has settled; otherwise a deep
// link into this group would show signed-in screens before the redirect.
export default function AppLayout() {
  const { loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
