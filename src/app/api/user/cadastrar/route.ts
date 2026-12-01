import { NextResponse } from "next/server";
import { PostUser } from "@/logRepository/userRepository";
import { validateEmail } from "@/utils/validation";

import { randomUUID } from "crypto";
import sharp from "sharp";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";

export const runtime = "nodejs";


export async function POST(requisicao: Request) {
    let caminhoArquivo: string | null = null;

    

    try {
        const dados = await requisicao.formData();

        const username = dados.get("username");
        const birth = dados.get("birth");
        const email = dados.get("email");
        const password = dados.get("password");
        const confPassword = dados.get("confPassword");
        const foto = dados.get("foto");

        if (
            !dados ||
            typeof username !== "string" || !username.trim() ||
            typeof birth !== "string" || !birth ||
            typeof email !== "string" || !email.trim() ||
            typeof password !== "string" || !password.trim() ||
            typeof confPassword !== "string" || !confPassword.trim() 
        ) {
            return NextResponse.json(
                { erro: "Preencha os campos corretamente." },
                { status: 400 }
            );
        }

        if (!validateEmail(email.trim())) {
            return NextResponse.json(
                { erro: "Email inválido!" },
                { status: 400 }
            );
        }

        if (
            password.trim() !== confPassword.trim()
        ){
            return NextResponse.json(
                { erro: "Senhas não conhecidem!" },
                { status: 400 }
            );
        }

        // Caminho padrão caso o usuário não envie uma foto
        let fotoUrl: string | null = null;

        // Processamento da foto
        if (foto instanceof File && foto.size > 0) {

            // Limite de 5 MB
            if (foto.size > 5 * 1024 * 1024) {
                return NextResponse.json(
                    { erro: "A imagem deve ter no máximo 5 MB." },
                    { status: 400 }
                );
            }

            const tiposPermitidos = [
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            if (!tiposPermitidos.includes(foto.type)) {
                return NextResponse.json(
                    { erro: "Formato de imagem não permitido." },
                    { status: 400 }
                );
            }

            // Converte o arquivo para Buffer
            const buffer = Buffer.from(await foto.arrayBuffer());

            // Processa e converte para WebP
            const imagem = await sharp(buffer)
                .rotate()
                .resize(512, 512, {
                    fit: "cover",
                    position: "centre"
                })
                .webp({ quality: 80 })
                .toBuffer();

            // Gera um nome único
            const nomeArquivo = `${randomUUID()}.webp`;

            // Define o diretório
            const diretorio = path.join(
                process.cwd(),
                "public",
                "uploads",
                "avatars"
            );

            // Cria o diretório caso não exista
            await mkdir(diretorio, { recursive: true });

            // Caminho completo do arquivo
            caminhoArquivo = path.join(diretorio, nomeArquivo);

            // Salva a imagem
            await writeFile(caminhoArquivo, imagem);

            // Caminho público para o banco
            fotoUrl = `/uploads/avatars/${nomeArquivo}`;
        }

        await PostUser({
            username: username.trim(),
            birth,
            email: email.trim(),
            password: password.trim(),
            foto: fotoUrl
        });

        return NextResponse.json(   
            { mensagem: "Usuário cadastrado!" },
            { status: 201 }
        );
    } catch (erro) {
        console.error(erro);

        if (caminhoArquivo) {
            try {
                await unlink(caminhoArquivo);
            } catch (erroArquivo) {
                console.error("Erro ao remover imagem:", erroArquivo);
            }
        }

        return NextResponse.json(
            { erro: "Não foi possivel realizar login!" },
            { status: 500 }
        );
    }
}
