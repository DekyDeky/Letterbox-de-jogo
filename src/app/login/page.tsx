"use client";

import { useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import styles from "./login.module.scss";
import { VT323 } from "next/font/google";
import input from "@/app/styles/input.module.scss";

const VT = VT323({
  weight: "400",
  subsets: ["latin"],
});

type SegundoFator =
  | { etapa: "codigo" }
  | { etapa: "cadastro"; chave: string; cadastro: string };

export default function Login() {
  const navegacao = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [fator, setFator] = useState<SegundoFator | null>(null);

  useEffect(() => {
          async function verificarLogin() {
              const resposta = await fetch("/api/user/me");
  
              if (resposta.ok) {
                  navegacao.push("/");
                  navegacao.refresh();
                  return;
              }
          }
  
          verificarLogin();
    }, []);

  async function enviarFormulario(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enviando) return;

    const dados = new FormData(event.currentTarget);
    setEnviando(true);
    setErro("");

    try {
      const resposta = await fetch("/api/user/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: dados.get("username"),
          password: dados.get("password"),
          codigo: fator ? dados.get("codigo") : undefined,
          cadastro: fator?.etapa === "cadastro" ? fator.cadastro : undefined,
        }),
      });
      const resultado = await resposta.json();

      if (!resposta.ok) {
        setErro(resultado.erro || "Não foi possível entrar.");
        return;
      }

      if (resultado.etapa === "concluido") {
        navegacao.replace("/");
        navegacao.refresh();
      } else if (
        resultado.etapa === "codigo" ||
        resultado.etapa === "cadastro"
      ) {
        setFator(resultado);
      } else {
        setErro("Resposta inesperada. Tente novamente");
      }
    } catch {
      setErro("Não foi possível enviar. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className={`${styles.login} ${VT.className}`}>
      <form className={styles.loginContainer} onSubmit={enviarFormulario}>
        <h1 className={`${styles.siteTitle}`}>ShelfBox</h1>
        <h2 className={styles.loginTitle}>
          {fator ? "Verificação em duas etapas" : "Login"}
        </h2>
        <div hidden={!!fator}>
          <div className={input.group}>
            <label htmlFor="inputUsername" className={input.label}>
              Apelido
            </label>
            <input
              id="inputUsername"
              name="username"
              autoComplete="username"
              required
              className={`${VT.className} ${input.input}`}
            />
          </div>
          <div className={input.group}>
            <label htmlFor="inputPassword" className={input.label}>
              Senha
            </label>
            <input
              id="inputPassword"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={`${VT.className} ${input.input}`}
            />
          </div>
        </div>
        {fator && (
          <div className={styles.mfa}>
            {fator.etapa === "cadastro" && (
              <>
                <p className={styles.description}>
                  Abra o aplicativo autenticador no celular, toque em adicionar
                  uma conta e escaneie o QR Code abaixo.
                </p>

                <div className={styles.qrcode}>
                  <QRCodeSVG
                    value={
                      `otpauth://totp/ShelfBox:Conta?secret=${encodeURIComponent(fator.chave)}` +
                      `&issuer=ShelfBox&algorithm=SHA1&digits=6&period=30`
                    }
                    size={220}
                    marginSize={4}
                    bgColor="#ffffff"
                    fgColor="#000000"
                    title="QR Code para vincular sua conta ShelfBox ao autenticador"
                  />

                  <details className={styles.details}>
                    <summary className={styles.summary}>Não consigo escanear o QR Code</summary>
                    <p>
                      Adicione uma conta por chave manual e selecione “baseada em
                      tempo”.
                    </p>
                    <code style={{ overflowWrap: "anywhere" }}>
                      {fator.chave}
                    </code>
                  </details>
                </div>
              </>
            )}

            <div className={styles.MFACode}>
            <div className={input.group}>
              <label htmlFor="codigo" className={input.label}>
                Código de 6 dígitos do aplicativo
              </label>
              <input
                id="codigo"
                name="codigo"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="[0-9]{6}"
                required
                autoFocus
                className={`${VT.className} ${input.input}`}
              />
            </div>
          

            

                <button
                type="button"
                disabled={enviando}
                onClick={() => {
                  setFator(null);
                  setErro("");
                }}
                className={`${VT.className} ${input.btn}`}
              >
                Voltar
              </button>
            </div>
          </div>

          
        )}

        {erro && <p role="alert">{erro}</p>}

        <button
          type="submit"
          disabled={enviando}
          className={`${VT.className} ${input.btn} ${styles.btn}`}
          >
          {fator ? "Confirmar código" : "Continuar"}
      </button>


      </form>

      {!fator &&
        <a href="/cadastrar" className={input.link}>
          Criar uma conta
        </a>
      }
    </main>
  );
}
