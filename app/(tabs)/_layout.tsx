import { Tabs } from "expo-router";
import { ColorValue, Text } from "react-native";

function TabIcon({ label, color }: { label: string; color: ColorValue }) {
  const icons: Record<string, string> = {
    monitor: "🌡️",
    historico: "📊",
    configuracoes: "⚙️",
  };
  return (
    <Text style={{ fontSize: 20, color }} maxFontSizeMultiplier={1.3}>
      {icons[label]}
    </Text>
  );
}

// Com a fonte do Android no máximo, "Configurações" não cabia na aba
function TabLabel({ children, color }: { children: string; color: ColorValue }) {
  return (
    <Text
      style={{ fontSize: 11, color, textAlign: "center" }}
      numberOfLines={1}
      adjustsFontSizeToFit
      maxFontSizeMultiplier={1.3}
    >
      {children}
    </Text>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#0f0f1a",
          borderTopColor: "#1e1e2e",
        },
        tabBarActiveTintColor: "#a78bfa",
        tabBarInactiveTintColor: "#475569",
        tabBarLabel: ({ children, color }) => <TabLabel color={color}>{children}</TabLabel>,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Monitor",
          tabBarIcon: ({ color }) => <TabIcon label="monitor" color={color} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: "Histórico",
          tabBarIcon: ({ color }) => (
            <TabIcon label="historico" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Configurações",
          tabBarIcon: ({ color }) => (
            <TabIcon label="configuracoes" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
