<div align="center">

# 🌡️ Sensorial

**Monitoramento de temperatura e umidade em tempo real com IoT, alertas no celular e painel na web.**

[![Expo SDK 57](https://img.shields.io/badge/Expo-SDK%2057-000020?logo=expo&logoColor=white)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.86-61DAFB?logo=react&logoColor=black)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![MQTT](https://img.shields.io/badge/MQTT-HiveMQ%20Cloud-660066?logo=mqtt&logoColor=white)](https://www.hivemq.com/mqtt/cloud-broker/)
[![ESP32](https://img.shields.io/badge/ESP32-DHT22-E7352C?logo=espressif&logoColor=white)](https://www.espressif.com)

[**🌐 Abrir a versão web**](https://sensorial-alpha.vercel.app) · [Como funciona](#-como-funciona) · [Como rodar](#-como-rodar) · [Equipe](#-equipe)

</div>

---

## 📖 Sobre o projeto

O **Sensorial** é o nosso Trabalho de Conclusão de Curso do **Técnico em Desenvolvimento de Sistemas do SENAI (2026)**.

A ideia é simples: um ESP32 com sensor DHT22 mede a temperatura e a umidade de um ambiente (uma sala de servidores, um laboratório, uma estufa...) e envia os dados para a nuvem. O aplicativo mostra tudo ao vivo, guarda o histórico e **avisa o usuário no celular** quando alguma medida sai da faixa que ele definiu.

O mesmo código roda no **celular (Android/iOS)** e no **navegador**, com um layout próprio para telas grandes.

<p align="center">
  <img src="docs/img/painel-web.png" alt="Painel do Sensorial na versão web" width="100%">
</p>

<table>
  <tr>
    <td width="30%" align="center"><img src="docs/img/app-celular.png" alt="App no celular" width="100%"><br><sub>App no celular</sub></td>
    <td width="70%" align="center"><img src="docs/img/historico-web.png" alt="Histórico na versão web" width="100%"><br><sub>Histórico com gráfico e estatísticas do período</sub></td>
  </tr>
</table>

---

## ✨ Funcionalidades

**Monitoramento**
- 📡 Leituras de temperatura e umidade a cada 5 segundos, ao vivo pelo MQTT
- 🌡️ Sensação térmica e ponto de orvalho calculados no app
- 📊 Painel com resumo das últimas 24 horas (mínima, média, máxima e tendência)
- 📈 Histórico com gráficos de 24 horas, 7 dias e 30 dias

**Alertas**
- 🔔 Faixas de temperatura e umidade configuráveis por dispositivo
- 🚦 Níveis de cada leitura: **Normal**, **Atenção**, **Crítico** e **Sem alerta**
- 📲 Notificação no celular (e no navegador) quando a leitura fica crítica, com intervalo mínimo de 5 minutos entre avisos

**Usuários e segurança**
- 🔐 Cadastro, login, confirmação de e-mail e recuperação de senha (Supabase Auth)
- 👥 Três níveis de usuário: **Administrador**, **Operador** e **Visualizador**
- 🛡️ Permissões aplicadas no app e no banco (Row Level Security)
- 📝 Registro de ações para auditoria, visível para administradores
- 🔗 Vários dispositivos por conta, vinculados por código

---

## 🧠 Como funciona

```mermaid
flowchart LR
    A["ESP32 + DHT22"] -- "MQTT sobre TLS<br/>(porta 8883)" --> B["HiveMQ Cloud"]
    B -- "WebSocket seguro<br/>(porta 8884)" --> C["App Sensorial<br/>celular e web"]
    A -- "HTTPS<br/>(RPC registrar_leitura)" --> D[("Supabase<br/>PostgreSQL + Auth")]
    C <-- "histórico, alertas,<br/>usuários" --> D
```

1. O **ESP32** lê o DHT22 e publica a leitura no broker **HiveMQ Cloud**.
2. O **app** assina o tópico do dispositivo e atualiza a tela na hora.
3. O ESP32 também grava cada leitura no **Supabase**, que guarda o histórico, os alertas e os usuários.
4. Quando uma leitura passa do limite, o app mostra o nível **Crítico** e dispara a notificação.

---

## 🛠️ Tecnologias

| Camada | Tecnologia |
|--------|-----------|
| Hardware | ESP32 + sensor DHT22 (simulado no [Wokwi](https://wokwi.com)) |
| Firmware | C++ (Arduino), `DHTesp`, `PubSubClient`, `ArduinoJson` |
| Broker MQTT | HiveMQ Cloud |
| Banco e autenticação | Supabase (PostgreSQL, Auth, Row Level Security, Realtime) |
| App | React Native 0.86 + Expo SDK 57 + TypeScript |
| Navegação | Expo Router (rotas por arquivos) |
| Gráficos | `react-native-chart-kit` |
| Notificações | `expo-notifications` |
| MQTT no app | MQTT.js via WebSocket seguro |
| Hospedagem web | Vercel |

---

## 📁 Estrutura do repositório

```
sensorial/
├── app/                     # Telas (Expo Router)
│   ├── (auth)/              # Login, cadastro, recuperação de senha, vincular dispositivo
│   ├── (tabs)/              # Monitor, Histórico e Configurações
│   └── usuarios.tsx         # Gestão de usuários e níveis (administrador)
├── components/              # Componentes reutilizáveis (gráfico 24h, diálogos, avisos)
├── constants/               # Tema e matriz de permissões
├── hooks/                   # Alertas, notificações, conexão, perfil, layout desktop
├── utils/                   # MQTT, cálculos de clima, mensagens de erro
├── firmware/                # Código do ESP32 (main.ino)
├── supabase/
│   ├── sql/                 # Scripts do banco (níveis de acesso, alertas, correções)
│   └── functions/           # Edge Function mqtt-listener
├── docs/img/                # Imagens do README
├── supabaseConfig.ts        # Cliente Supabase do app
└── vercel.json              # Configuração do deploy web
```

---

## 🚀 Como rodar

### Pré-requisitos

- [Node.js](https://nodejs.org) 20 ou mais novo
- App **Expo Go** no celular, ou um emulador Android/iOS
- Para o firmware: [Wokwi](https://wokwi.com) (simulador) ou Arduino IDE 2 com placa ESP32

### App (celular)

```bash
git clone https://github.com/vitorsyn/sensorial.git
cd sensorial
npm install
npx expo start
```

Escaneie o QR Code com o Expo Go. Para gerar um APK de Android:

```bash
npx eas-cli build --platform android --profile preview
```

### Versão web

```bash
npx expo start --web
```

A versão publicada fica em **[sensorial-alpha.vercel.app](https://sensorial-alpha.vercel.app)** e é atualizada automaticamente a cada mudança na branch `main`.

### Firmware (ESP32)

1. Crie um projeto ESP32 no Wokwi (ou abra a Arduino IDE) e cole o conteúdo de [`firmware/main.ino`](firmware/main.ino).
2. Ligue o DHT22 no **pino 15** e adicione as bibliotecas `DHTesp`, `PubSubClient` e `ArduinoJson`.
3. Rode a simulação. O ESP32 começa a publicar no tópico `sensorial/<código>/dados`.
4. No app, vá em **Adicionar dispositivo** e informe o mesmo código para vincular.

> Para usar a sua própria infraestrutura, troque os dados do Wi-Fi, do HiveMQ e do Supabase no topo de `firmware/main.ino` e em `supabaseConfig.ts` / `utils/mqtt.ts`.

### Banco de dados

Os scripts em [`supabase/sql/`](supabase/sql) criam os níveis de acesso, as regras de segurança e as funções usadas pelo app. Rode-os no **SQL Editor** do Supabase e defina o primeiro administrador com:

```sql
update public.usuarios set perfil = 'admin' where email = 'seu@email.com';
```

---

## 🗄️ Banco de dados

| Tabela | Descrição |
|--------|-----------|
| `usuarios` | Perfil de cada usuário, ligado ao Supabase Auth |
| `dispositivos` | ESP32 vinculados a cada conta |
| `sensores` | Sensores de cada dispositivo |
| `leituras` | Histórico de temperatura e umidade |
| `alertas` | Faixas configuradas e eventos de alerta |
| `permissoes_perfil` | O que cada nível de usuário pode fazer |
| `registro_acoes` | Auditoria (níveis alterados, alertas, dispositivos) |

### Níveis de usuário

| Permissão | Administrador | Operador | Visualizador |
|-----------|:---:|:---:|:---:|
| Ver painel e histórico | ✅ | ✅ | ✅ |
| Ver dispositivos de todos os usuários | ✅ | — | ✅ |
| Vincular e alterar dispositivos | ✅ | ✅ | — |
| Ligar alertas e definir faixas | ✅ | ✅ | — |
| Alterar o nível de outros usuários | ✅ | — | — |
| Ver o registro de ações | ✅ | — | — |

Novos cadastros entram como **Operador**. A matriz do app fica em [`constants/permissoes.ts`](constants/permissoes.ts) e segue a mesma regra do banco.

### Níveis das leituras

| Nível | Quando |
|-------|--------|
| 🟢 Normal | Dentro da faixa configurada |
| 🟠 Atenção | A menos de 2 °C ou 5 % do limite da faixa |
| 🔴 Crítico | Fora da faixa (dispara a notificação) |
| ⚪ Sem alerta | Alerta desligado para aquela medida |

---

## 👥 Equipe

| | Integrante |
|---|---|
| 👨‍💻 | João Vitor Silva |
| 👨‍💻 | Dailan Jesus |
| 👨‍💻 | Crismaik Lima |
| 👨‍💻 | Luis Felipe |

Projeto desenvolvido no curso **Técnico em Desenvolvimento de Sistemas** do **SENAI**, em 2026.

---

## 📄 Licença

Projeto acadêmico, feito para fins educacionais. Sinta-se à vontade para estudar o código e se inspirar nele.
