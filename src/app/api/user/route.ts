import { NextResponse } from "next/server";
import { selectAllUsers, selectUserById, deleteUser, Login} from "@/logRepository/userRepository";
import { deleteUserPhoto } from "@/utils/deleteImage";
import { cookies } from "next/headers";
import bcrypt from "bcrypt";
import { verificarToken } from "@/lib/session";

export async function GET() {
    try {
        const users = await selectAllUsers();
        return NextResponse.json(users)
    } catch (error) {
        console.error(error);
        return NextResponse.json(
            { error: "unhe" },
            { status: 500 }
        );
    }
}


export async function DELETE(requisicao: Request) {
    try {
        // Recupera a sessão
        const cookieStore = await cookies();
        const token = cookieStore.get("session")?.value;

        if (!token) {
            return NextResponse.json(
                { erro: "Você precisa estar logado." },
                { status: 401 }
            );
        }

        // Identifica o usuário pelo JWT
        const usuario = await verificarToken(token);

        if (!usuario) {
            return NextResponse.json(
                { erro: "Sessão inválida." },
                { status: 401 }
            );
        }

        const dados = await requisicao.json();

        if (
            typeof dados.password !== "string" ||
            !dados.password.trim()
        ) {
            return NextResponse.json(
                { erro: "Informe sua senha." },
                { status: 400 }
            );
        }

        // Busca o usuário no banco
        const usuarioBanco = await selectUserById(usuario.id);

        if (!usuarioBanco) {
            return NextResponse.json(
                { erro: "Usuário não encontrado." },
                { status: 404 }
            );
        }

        console.log(usuarioBanco)
        console.log(dados)

        // Confere a senha
        if (
            !(await bcrypt.compare(dados.password, usuarioBanco.password))
        ) {
            return NextResponse.json(
                { erro: "Senha incorretos." }, { status: 401 });
        }

        // Exclui o usuário e seus dados relacionados
        await deleteUser(usuario.id);

        await deleteUserPhoto(usuarioBanco.foto);

        // Encerra a sessão
        cookieStore.set("session", "", {
            httpOnly: true,
            expires: new Date(0),
            path: "/"
        });

        return NextResponse.json(
            { mensagem: "Conta excluída com sucesso!" },
            { status: 200 }
        );

    } catch (erro) {
        console.error("Erro ao excluir usuário:", erro);

        return NextResponse.json(
            { erro: "Não foi possível excluir a conta." },
            { status: 500 }
        );
    }
}