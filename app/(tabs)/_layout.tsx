import { BottomTabBar } from "expo-router/js-tabs";
import { Tabs } from "expo-router";
import { ColorValue, Text, View } from "react-native";
import { LARGURA_MENU_LATERAL, useDesktop } from "../../hooks/use-desktop";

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

// No PC (navegador largo) as abas viram um menu lateral, com o nome do
// sistema no topo
function MarcaMenuLateral() {
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 28, paddingBottom: 24 }}>
      <Text style={{ color: "#fff", fontSize: 22, fontWeight: "bold", letterSpacing: 2 }}>
        Sensorial
      </Text>
      <Text style={{ color: "#475569", fontSize: 12, marginTop: 4 }}>
        Monitoramento ambiental
      </Text>
    </View>
  );
}

export default function TabLayout() {
  const desktop = useDesktop();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: desktop
          ? {
              backgroundColor: "#0b0b14",
              borderRightWidth: 0,
              width: LARGURA_MENU_LATERAL,
              paddingHorizontal: 8,
            }
          : {
              backgroundColor: "#0f0f1a",
              borderTopColor: "#1e1e2e",
            },
        tabBarActiveTintColor: "#a78bfa",
        tabBarInactiveTintColor: "#475569",
        ...(desktop
          ? {
              tabBarPosition: "left",
              tabBarVariant: "material",
              tabBarLabelPosition: "beside-icon",
              tabBarActiveBackgroundColor: "#1e1e2e",
              tabBarItemStyle: { borderRadius: 10, marginBottom: 4, marginRight: 8, paddingHorizontal: 12, height: 44 },
              tabBarLabelStyle: { fontSize: 14, marginLeft: 12 },
            }
          : {
              tabBarLabel: ({ children, color }: { children: string; color: ColorValue }) => (
                <TabLabel color={color}>{children}</TabLabel>
              ),
            }),
      }}
      // Nome do sistema no topo do menu lateral (só no PC)
      tabBar={(props) =>
        desktop ? (
          <View style={{ width: LARGURA_MENU_LATERAL, backgroundColor: "#0b0b14", borderRightWidth: 1, borderRightColor: "#1e1e2e" }}>
            <MarcaMenuLateral />
            <View style={{ flex: 1 }}>
              <BottomTabBar {...props} />
            </View>
          </View>
        ) : (
          <BottomTabBar {...props} />
        )
      }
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
