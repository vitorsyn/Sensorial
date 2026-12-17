# Correções do plano de testes (Teste de Sistemas)

Correções dos 16 erros do documento "Sensorial IoT · Erros encontrados nos
cenários de testes". Parte delas é só no app; outras precisam de **3 ajustes
no painel do Supabase** e de **1 script SQL**. Siga a ordem abaixo.

## 1. O que fazer no Supabase (uma vez)

### 1.1 Rodar o SQL
SQL Editor → colar e rodar `supabase/sql/correcoes-plano-de-testes.sql`
(depois de `corrige-alertas-e-realtime.sql` e `niveis-de-acesso.sql`).
Pode rodar mais de uma vez.

### 1.2 Links do e-mail (erros 01, 04 e 07)
Authentication → **URL Configuration**:

| Campo | Valor |
|---|---|
| Site URL (opcional, só é usado se o app não mandar endereço) | `sensorial://auth-callback` |
| Redirect URLs (adicionar as três) | `sensorial://**` · `exp://**` · `http://localhost:8081/**` |

`sensorial://` é o APK, `exp://` é o Expo Go e `localhost:8081` é o
`npx expo start --web`. As **Redirect URLs** são o essencial: sem elas o Supabase ignora o endereço
que o app manda e continua usando o localhost:3000.

### 1.3 Exigir confirmação de e-mail (erro 01)
Authentication → Sign In / Providers → **Email** → ligar **Confirm email**.
O app também bloqueia, por conta própria, contas que não confirmaram.

### 1.4 Código no e-mail (funciona em qualquer aparelho)
Authentication → **Email Templates**. Em **Confirm signup** e **Reset
password**, acrescente uma linha com o código:

```html
<p>Ou digite este código no app: <strong>{{ .Token }}</strong></p>
```

Assim, mesmo abrindo o e-mail no computador, a pessoa digita o código no
celular (tela "Verifique seu e-mail").

## 2. Firmware (Wokwi/ESP32)
Copie o novo `firmware/main.ino` para o projeto do Wokwi. Agora ele grava o
histórico pelo **código do dispositivo** (`registrar_leitura`) em vez de um
`sensor_id` fixo, então qualquer simulador vinculado a qualquer conta tem
histórico. O firmware antigo continua funcionando para o dispositivo antigo.

Para testar com outro simulador, troque `mqttToken`/`mqttTopic` por um código
novo (4 a 12 letras/números, ex.: `b7c8d9e0`) e vincule esse código no app.

## 3. O que mudou, erro por erro

| # | Erro | Correção |
|---|---|---|
| 01 | Confirmação leva ao localhost; conta entra sem confirmar | Link volta para o app (`sensorial://auth-callback`), código de 6 dígitos como alternativa, conta sem e-mail confirmado é desconectada |
| 02 | Ícone de senha invertido no login | Componente `CampoSenha`: 🙈 = oculta, 👁️ = visível, com o texto "Mostrar/Ocultar" |
| 03 | "E-mail ou senha incorretos" sem internet | `utils/erros.ts` separa falta de internet de senha errada |
| 04 | Cadastro cai na tela de recuperação | Tela "Verifique seu e-mail" tem versão de cadastro e de recuperação; o reenvio reenvia o e-mail certo |
| 05 | Ícones invertidos no cadastro | Mesmo `CampoSenha` nos dois campos |
| 06 | E-mail já cadastrado não é bloqueado | App detecta a resposta do Supabase para e-mail repetido e avisa |
| 07 | Recuperação leva ao localhost | Link volta para o app e abre a nova tela "Nova senha"; também aceita o código |
| 08 | E-mail inexistente sem mensagem | Função `email_cadastrado` no banco; o app avisa "E-mail não encontrado" |
| 09 | Erro técnico na recuperação offline | Mensagem amigável de sem conexão |
| 10 | "Dispositivo não encontrado" ao vincular | `vincular_dispositivo` cria o dispositivo quando o código é novo; o app confere no MQTT se o dispositivo está enviando dados |
| 11 | Código do backend na vinculação offline | Mensagem amigável de sem conexão |
| 12 | Toda conta nova vem com o mesmo dispositivo | Regras de acesso (RLS) refeitas: cada conta vê só os seus (admin/visualizador continuam vendo todos) |
| 13 | Não dá para editar o dispositivo | Botão **Editar** (nome e local) em Configurações → Meus dispositivos |
| 14 | Não dá para excluir o dispositivo | Botão **Remover**: tira da conta e apaga os alertas; o histórico fica e o código pode ser vinculado de novo |
| 15 | Offline não avisa | Faixa vermelha "Sem conexão com a internet" no topo, com "Tentar de novo" |
| 16 | Fonte grande corta textos | Com a fonte do Android aumentada, o Monitor passa para uma coluna e o resumo vira lista; linhas quebram em vez de sobrepor; títulos, cards e abas têm limite de aumento |

## 4. Como retestar rápido
1. Cadastro com e-mail novo → tela de cadastro (não de recuperação) → código ou link → entra no painel.
2. Cadastro com e-mail já usado → aviso "E-mail já cadastrado".
3. Login sem confirmar → aviso para confirmar, com "Reenviar e-mail".
4. Modo avião: login, recuperação e vinculação mostram "Sem conexão…" e a faixa vermelha aparece.
5. Conta nova → Monitor mostra "Nenhum dispositivo vinculado".
6. Vincular o código do simulador ligado → vincula. Em outra conta, o mesmo código → "já vinculado a outra conta".
7. Configurações → Editar / Remover.
8. Android: Configurações → Tela → Tamanho da fonte no máximo → abrir Monitor e Configurações.
