import React from "react";
import { StatusBar, SafeAreaView } from "react-native";
import { ThemeProvider } from "@stefany/shared";
import { ProveedorAuth } from "./features/auth";
import { ProveedorNavegacion } from "./navegacion/ContextoNavegacion";
import { AppRoutes } from "./navegacion/AppRoutes";

export default function App() {
  return (
    <ThemeProvider>
      <ProveedorAuth>
        <ProveedorNavegacion>
          <StatusBar barStyle="dark-content" backgroundColor="#FAF8F5" />
          <SafeAreaView style={{ flex: 1, backgroundColor: "#FAF8F5" }}>
            <AppRoutes />
          </SafeAreaView>
        </ProveedorNavegacion>
      </ProveedorAuth>
    </ThemeProvider>
  );
}