// Traduz erros do Supabase (Auth e banco) para mensagens que o usuário
// entende. Nunca mostrar error.message cru: sem internet ele vira
// "AuthRetryableFetchError: Network request failed" ou um código do backend.

type ErroQualquer = {
  name?: string;
  message?: string;
  code?: string;
  status?: number;
} | null | undefined;

export const MSG_DEMOROU =
  "O servidor demorou demais para responder. Tente de novo em instantes.";

export const MSG_SEM_INTERNET =
  "Sem conexão com a internet. Verifique o Wi-Fi ou os dados móveis e tente de novo.";

const MSG_GENERICA = "Algo deu errado. Tente novamente em alguns instantes.";

export function ehErroDeRede(erro: ErroQualquer | unknown): boolean {
  if (!erro) return false;
  const e = erro as ErroQualquer;
  const texto = `${e?.name ?? ""} ${e?.message ?? ""}`.toLowerCase();
  // O Supabase também usa AuthRetryableFetchError para erro 5xx do
  // servidor (ex.: falha no envio do e-mail). Só é falta de internet
  // quando nem houve resposta (status 0).
  if (e?.name === "AuthRetryableFetchError" && (e.status ?? 0) > 0) return false;
  return (
    e?.name === "AuthRetryableFetchError" ||
    texto.includes("network request failed") ||
    texto.includes("failed to fetch") ||
    texto.includes("network error") ||
    texto.includes("networkerror") ||
    texto.includes("load failed")
  );
}

// Nosso limite de tempo (comTempoLimite) estourou: o servidor respondeu
// devagar (ex.: envio de e-mail lento), não é necessariamente falta de rede
export function ehTempoEsgotado(erro: unknown): boolean {
  return erro instanceof Error && erro.message === "timeout";
}

// Erros do Supabase Auth (login, cadastro, recuperação de senha)
export function mensagemErroAuth(erro: ErroQualquer | unknown): string {
  if (!erro) return MSG_GENERICA;
  if (ehTempoEsgotado(erro)) return MSG_DEMOROU;
  if (ehErroDeRede(erro)) return MSG_SEM_INTERNET;

  const e = erro as ErroQualquer;
  const codigo = e?.code ?? "";
  const texto = (e?.message ?? "").toLowerCase();
  if (e?.status === 504 || codigo === "request_timeout") return MSG_DEMOROU;

  if ((e?.status ?? 0) >= 500 || codigo === "unexpected_failure") {
    if (texto.includes("sending") || texto.includes("email"))
      return "Não foi possível enviar o e-mail agora. Tente novamente em alguns minutos.";
    return "O servidor está com problema no momento. Tente novamente em alguns minutos.";
  }
  if (codigo === "invalid_credentials" || texto.includes("invalid login credentials"))
    return "E-mail ou senha incorretos.";
  if (codigo === "email_not_confirmed" || texto.includes("email not confirmed"))
    return "Confirme seu e-mail antes de entrar. Procure a mensagem do Sensorial na sua caixa de entrada (e no spam).";
  if (codigo === "user_already_exists" || codigo === "email_exists" || texto.includes("already registered"))
    return "Este e-mail já está cadastrado. Entre com sua senha ou use \"Esqueceu a senha?\".";
  if (codigo === "weak_password" || texto.includes("password should be"))
    return "Senha fraca. Use pelo menos 6 caracteres.";
  if (codigo === "same_password" || texto.includes("different from the old"))
    return "A nova senha precisa ser diferente da senha atual.";
  if (codigo === "email_address_invalid" || texto.includes("invalid format") || texto.includes("is invalid"))
    return "E-mail inválido. Confira se digitou corretamente.";
  if (codigo.includes("rate_limit") || e?.status === 429 || texto.includes("rate limit") || texto.includes("for security purposes"))
    return "Muitas tentativas seguidas. Aguarde um minuto e tente de novo.";
  if (codigo === "otp_expired" || texto.includes("expired") || texto.includes("token has expired or is invalid"))
    return "Código ou link expirado ou inválido. Peça um novo e tente de novo.";
  if (codigo === "user_not_found")
    return "Não existe conta com este e-mail.";
  if (codigo === "signup_disabled")
    return "Novos cadastros estão desativados no momento.";
  return MSG_GENERICA;
}

// Erros do banco (consultas e funções RPC). Mensagens que nós mesmos
// lançamos no SQL (raise exception '...') já estão em português e podem
// ser mostradas; códigos técnicos do Postgres/PostgREST, não.
export function mensagemErroBanco(erro: ErroQualquer | unknown): string {
  if (!erro) return MSG_GENERICA;
  if (ehTempoEsgotado(erro)) return MSG_DEMOROU;
  if (ehErroDeRede(erro)) return MSG_SEM_INTERNET;

  const e = erro as ErroQualquer;
  const codigo = e?.code ?? "";
  const msg = e?.message ?? "";

  // P0001 = raise exception do nosso SQL (mensagem amigável)
  if (codigo === "P0001" && msg) return msg;
  if (codigo === "42501") return "Seu nível de acesso não permite esta ação.";
  if (codigo === "PGRST202" || codigo === "42883")
    return "Esta função ainda não foi ativada no banco. Avise o administrador do sistema.";
  if (codigo === "23505") return "Este registro já existe.";
  if (codigo === "PGRST301" || e?.status === 401)
    return "Sua sessão expirou. Saia e entre novamente.";
  return MSG_GENERICA;
}

// Coloca um limite de tempo em qualquer promessa. Sem internet algumas
// chamadas ficam penduradas em vez de falhar.
export function comTempoLimite<T>(promessa: PromiseLike<T>, ms = 30000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    Promise.resolve(promessa).then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (err) => {
        clearTimeout(t);
        reject(err);
      },
    );
  });
}
