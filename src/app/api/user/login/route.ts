import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import type { RowDataPacket } from "mysql2";
import { NextResponse } from "next/server";

import db from "@/lib/db";
import { Login } from "@/logRepository/userRepository";
import { criarToken } from "@/lib/session";

const bcrypt = require("bcrypt");

const periodo = 30;
const tentativasMaximas = 3;
const janelaDeTentativas = 300;

interface EstadoMFa extends RowDataPacket {
  segredo: string | null;
  ultimo_passo: number | null;
  falhas: number;
  inicio_janela: number;
}

function json(dados: Record<string, unknown>, status = 200) {
  return NextResponse.json(dados, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function chaveServidor() {
  const valor = process.env.MFA_ENCRYPTION_KEY;

  if (!valor || !/^[0-9a-f]{64}$/i.test(valor)) {
    throw new Error(
      "Configure MFA_ENCRYPTION_KEY com 32 bytes em hexadecimal.",
    );
  }

  return Buffer.from(valor, "hex");
}

function base32(segredo: Buffer) {
  const bits = Array.from(segredo, (byte) =>
    byte.toString(2).padStart(8, "0"),
  ).join("");

  const alfabeto = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

  return bits
    .match(/.{5}/g)!
    .map((grupo) => alfabeto[parseInt(grupo, 2)])
    .join("");
}

function validarCodigo(
  segredo: Buffer,
  codigo: string,
  ultimo: number,
  agora: number,
) {
  const atual = Math.floor(agora / periodo);

  for (const passo of [atual, atual - 1, atual + 1]) {
    if (passo <= ultimo) continue;

    const contador = Buffer.alloc(8);
    contador.writeBigUInt64BE(BigInt(passo));

    const hash = createHmac("sha1", segredo).update(contador).digest();

    const deslocamento = hash[hash.length - 1] & 15;
    const numero = (hash.readUInt32BE(deslocamento) & 0x7fffffff) % 1000000;
    const esperado = String(numero).padStart(6, "0");

    if (timingSafeEqual(Buffer.from(esperado), Buffer.from(codigo))) {
      return passo;
    }
  }

  return null;
}

function selar(segredo: Buffer, id: number, cadastro: boolean) {
  const jwt = new EncryptJWT({ segredo: segredo.toString("base64") })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setSubject(String(id))
    .setAudience(cadastro ? "shelfbox-cadastro" : "shelfbox-mfa");

  if (cadastro) jwt.setExpirationTime("10m");

  return jwt.encrypt(chaveServidor());
}

async function abrir(token: string, id: number, cadastro: boolean) {
  const { payload } = await jwtDecrypt(token, chaveServidor(), {
    subject: String(id),
    audience: cadastro ? "shelfbox-cadastro" : "shelfbox-mfa",
    keyManagementAlgorithms: ["dir"],
    contentEncryptionAlgorithms: ["A256GCM"],
  });

  if (typeof payload.segredo !== "string") {
    throw new Error("Chave MFA inválida.");
  }

  return Buffer.from(payload.segredo, "base64");
}

async function verificar(
  id: number,
  codigo: string | undefined,
  cadastro: string | undefined,
) {
  const conexao = await db.getConnection();

  try {
    await conexao.beginTransaction();

    await conexao.execute(
      `INSERT INTO user_mfa (id_user)
             VALUES (?)
             ON DUPLICATE KEY UPDATE id_user = VALUES(id_user)`,
      [id],
    );

    const [linhas] = await conexao.execute<EstadoMFa[]>(
      `SELECT segredo, ultimo_passo, falhas, inicio_janela
             FROM user_mfa
             WHERE id_user = ?
             FOR UPDATE`,
      [id],
    );

    const estado = linhas[0];
    const agora = Math.floor(Date.now() / 1000);
    const mesmaJanela = agora < estado.inicio_janela + janelaDeTentativas;
    const falhas = mesmaJanela ? estado.falhas : 0;

    if (falhas >= tentativasMaximas) {
      await conexao.commit();
      return json(
        {
          erro: "Muitas tentativas. Tente novamente em alguns minutos.",
        },
        429,
      );
    }

    if (codigo === undefined) {
      await conexao.commit();

      if (estado.segredo) {
        return json({ etapa: "codigo" });
      }

      const segredo = randomBytes(20);

      return json({
        etapa: "cadastro",
        chave: base32(segredo),
        cadastro: await selar(segredo, id, true),
      });
    }

    let segredo: Buffer;

    if (estado.segredo) {
      segredo = await abrir(estado.segredo, id, false);
    } else {
      try {
        segredo = await abrir(cadastro ?? "", id, true);
      } catch {
        await conexao.rollback();
        return json(
          {
            erro: "Configuração inválida ou expirada. Volte e inicie novamente.",
          },
          400,
        );
      }
    }

    const passo = validarCodigo(
      segredo,
      codigo,
      estado.ultimo_passo ?? -1,
      agora,
    );

    if (passo === null) {
      await conexao.execute(
        `UPDATE user_mfa
                 SET falhas = ?, inicio_janela = ?
                 WHERE id_user = ?`,
        [falhas + 1, mesmaJanela ? estado.inicio_janela : agora, id],
      );

      await conexao.commit();

      return json(
        {
          erro: "Código inválido ou já usado. Confira o código atual no aplicativo.",
        },
        401,
      );
    }

    const segredoCifrado = estado.segredo ?? (await selar(segredo, id, false));

    await conexao.execute(
      `UPDATE user_mfa
             SET segredo = ?, ultimo_passo = ?, falhas = 0, inicio_janela = 0
             WHERE id_user = ?`,
      [segredoCifrado, passo, id],
    );

    await conexao.commit();
    return null;
  } catch (erro) {
    await conexao.rollback();
    throw erro;
  } finally {
    conexao.release();
  }
}

export async function POST(requisicao: Request) {
  try {
    const user = await requisicao.json();

    if (
      !user ||
      typeof user.username !== "string" ||
      !user.username.trim() ||
      typeof user.password !== "string" ||
      !user.password.trim()
    ) {
      return NextResponse.json(
        { erro: "Preencha os campos corretamente." },
        { status: 400 },
      );
    }

    const passwordBD = await Login(user.username);

    if (
      !passwordBD ||
      !(await bcrypt.compare(user.password, passwordBD.password))
    ) {
      return json({ erro: "Usuário ou senha incorretos." }, 401);
    }

    if (
      user.codigo !== undefined &&
      (typeof user.codigo !== "string" || !/^[0-9]{6}$/.test(user.codigo))
    ) {
      return json({ erro: "Informe o código de 6 dígitos." }, 400);
    }

    if (
      user.cadastro !== undefined &&
      (typeof user.cadastro !== "string" || user.cadastro.length > 2048)
    ) {
      return json({ erro: "Configuração do autenticador inválida." }, 400);
    }

    const pendencia = await verificar(
      passwordBD.id_user,
      user.codigo,
      user.cadastro,
    );
    if (pendencia) return pendencia;

    const token = await criarToken(passwordBD.id_user, passwordBD.username);
    const resposta = json({
      etapa: "concluido",
      mensagem: "Login feito com sucesso!",
    });

    resposta.cookies.set("session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return resposta;
  } catch (erro) {
    console.error(erro);
    return NextResponse.json(
      { erro: "500: Não foi possível realizar Login" },
      { status: 500 },
    );
  }
}
