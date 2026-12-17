import { Stack } from "expo-router";
import { View } from "react-native";
import { useDesktop } from "../../hooks/use-desktop";

export default function AuthLayout() {
  const desktop = useDesktop();

  const telas = (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="cadastro" />
      <Stack.Screen name="recuperar-senha" />
      <Stack.Screen name="confirmacao-email" />
      <Stack.Screen name="nova-senha" />
      <Stack.Screen name="adicionar-dispositivo" />
    </Stack>
  );

  if (!desktop) return telas;

  // No PC os formulários ficam numa coluna centralizada, em vez de
  // esticar pela tela inteira
  return (
    <View style={{ flex: 1, backgroundColor: "#07070d", alignItems: "center" }}>
      <View
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 520,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: "#1e1e2e",
          overflow: "hidden",
        }}
      >
        {telas}
      </View>
    </View>
  );
}
