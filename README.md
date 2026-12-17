# Sensorial 🌡️

Monitoramento de temperatura e umidade em tempo real via IoT, com alertas no smartphone.

> Projeto de TCC — Técnico em Desenvolvimento de Sistemas · SENAI · 2026  
> Equipe: João Vitor Silva · Dailan Jesus · Crismaik Lima · Luis Felipe

---

## Visão geral

O **Sensorial** conecta sensores físicos (ESP32 + DHT22) à nuvem via protocolo MQTT e exibe os dados em um aplicativo mobile multiplataforma. Quando a temperatura ou umidade ultrapassa os limites configurados, o usuário recebe uma notificação push automática.

```
ESP32 + DHT22
     │  MQTT over TLS (porta 8883)
     ▼
HiveMQ Cloud
     │  WebSocket Secure (porta 8884)
     ▼
React Native App ──► Supabase (histórico + alertas)
```

---

## Funcionalidades

- Leitura de temperatura e umidade a cada 5 segundos
- Transmissão segura via MQTTS (TLS)
- Histórico de leituras persistido no Supabase (PostgreSQL)
- Alertas configuráveis com cooldown de 5 minutos por tipo
- Notificações push nativas (Android)
- Cadastro e autenticação de usuários via Supabase Auth
- Suporte a múltiplos dispositivos por conta
- Níveis de usuário (Administrador, Operador, Visualizador) com permissões aplicadas no app e no banco
- Painel com resumo das últimas 24h, sensação térmica, ponto de orvalho e status de cada leitura
- Níveis de controle das leituras: Normal, Atenção, Crítico e Sem alerta
- Registro de ações (auditoria) visível para administradores

---

## Estrutura do repositório

```
sensorial/
├── app/                    # Telas do app (Expo Router)
│   ├── (auth)/             # Login, cadastro, recuperação de senha
│   └── (tabs)/             # Dashboard, explorar, configurações
├── firmware/               # Código do ESP32
│   ├── main.ino            # Sketch principal
│   └── config_example.h   # Template de credenciais (copiar → config.h)
├── supabase/               # Funções Edge e configuração do banco
├── supabaseConfig.ts       # Cliente Supabase para o app
└── assets/                 # Ícones e imagens
```

---

## Pré-requisitos

### Firmware (ESP32)
- Arduino IDE 2.x
- Bibliotecas: `DHT sensor library`, `PubSubClient`, `ArduinoJson`, `WiFiClientSecure`
- Placa: ESP32 Dev Module

### App (React Native)
- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- EAS CLI para builds (`npm install -g eas-cli`)

---

## Como rodar

### 1. Firmware

```bash
# 1. Clone o repositório
git clone https://github.com/vitorsyn/sensorial.git

# 2. Copie o template de credenciais
cp firmware/config_example.h firmware/config.h

# 3. Edite firmware/config.h com suas credenciais reais:
#    - Wi-Fi (SSID e senha)
#    - HiveMQ (host, usuário, senha, token)
#    - Supabase (URL e anon key)
#    - ID do sensor

# 4. Abra firmware/main.ino no Arduino IDE e carregue no ESP32
```

### 2. App

```bash
# 1. Instale dependências
npm install

# 2. Inicie em modo desenvolvimento
npx expo start

# 3. Para gerar APK (Android)
eas build --platform android --profile preview
```

### 3. Versão web (computador)

O mesmo app roda no navegador, com layout próprio para tela grande
(menu lateral e painel em colunas). Para testar: `npx expo start --web`.
Para publicar na Vercel, veja [DEPLOY-VERCEL.md](DEPLOY-VERCEL.md).

---

## Variáveis de ambiente / credenciais

| Onde | Arquivo | O que configurar |
|------|---------|-----------------|
| ESP32 | `firmware/config.h` | Wi-Fi, HiveMQ, Supabase |
| App | `supabaseConfig.ts` | URL e anon key do Supabase |


---
## Banco de dados (Supabase)

5 tabelas com Row Level Security habilitado:

| Tabela | Descrição |
|--------|-----------|
| `usuarios` | Perfis de usuário vinculados ao Auth |
| `dispositivos` | ESP32 registrados por conta |
| `sensores` | Sensores físicos por dispositivo |
| `leituras` | Histórico de temperatura e umidade |
| `alertas` | Eventos de alerta com timestamp |
| `permissoes_perfil` | Matriz explícita: o que cada nível pode fazer |
| `registro_acoes` | Auditoria (níveis alterados, alertas, dispositivos) |

### Níveis de usuário

| Permissão | Administrador | Operador | Visualizador |
|-----------|:---:|:---:|:---:|
| Ver painel e histórico | ✓ | ✓ | ✓ |
| Ver dispositivos de todos os usuários | ✓ | — | ✓ |
| Vincular e alterar dispositivos | ✓ | ✓ | — |
| Ligar alertas e definir faixas | ✓ | ✓ | — |
| Alterar o nível de outros usuários | ✓ | — | — |
| Ver o registro de ações | ✓ | — | — |

Para ativar, rode `supabase/sql/niveis-de-acesso.sql` no SQL Editor e defina o
primeiro administrador com
`update public.usuarios set perfil = 'admin' where email = '...';`.
Novos cadastros entram como Operador. A matriz do app fica em
`constants/permissoes.ts` e precisa bater com a do SQL.

### Níveis de controle das leituras

| Nível | Quando |
|-------|--------|
| Normal | Dentro da faixa configurada |
| Atenção | A menos de 2 °C ou 5 % do limite da faixa |
| Crítico | Fora da faixa (dispara a notificação) |
| Sem alerta | Alerta desligado para aquela medida |

---

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Firmware | C++ (Arduino), ESP32, DHT22 |
| Broker MQTT | HiveMQ Cloud |
| Backend | Supabase (PostgreSQL + Auth + Edge Functions) |
| App mobile | React Native + Expo SDK 57 + TypeScript |
| Roteamento | Expo Router (file-based) |
| Notificações | expo-notifications |
| MQTT no app | MQTT.js via WebSocket Secure |

---

## Licença

Projeto acadêmico — SENAI 2026. Uso educacional.
