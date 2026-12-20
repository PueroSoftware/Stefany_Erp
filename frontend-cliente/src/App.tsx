import React from "react";
import { StatusBar, SafeAreaView } from "react-native";
import { ThemeProvider, ProveedorAuth } from "@stefany/shared";
import { ProveedorNavegacion } from "./navegacion/ContextoNavegacion";
import { ProveedorModalProducto } from "./features/catalog/context/ContextoModalProducto";
import { AppRoutes } from "./navegacion/AppRoutes";

export default function App() {
  return (
    <ThemeProvider>
      <ProveedorAuth>
        <ProveedorNavegacion>
          <ProveedorModalProducto>
            <StatusBar barStyle="dark-content" backgroundColor="#FAF8F5" />
            <SafeAreaView style={{ flex: 1, backgroundColor: "#FAF8F5" }}>
              <AppRoutes />
            </SafeAreaView>
          </ProveedorModalProducto>
        </ProveedorNavegacion>
      </ProveedorAuth>
    </ThemeProvider>
  );
}