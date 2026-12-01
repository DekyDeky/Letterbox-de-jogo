'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import style from './header.module.scss'

export default function Header(){

    const [userID, setUserID] = useState(0)

    const navegacao = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        async function verificarLogin() {
            const resposta = await fetch("/api/user/me");

            if (!resposta.ok) {
                navegacao.push("/login");
                navegacao.refresh();
                return;
            }

            const dados = await resposta.json()
            setUserID(Number(dados.usuario.id))
        }

        verificarLogin();
    }, []);

    const header: Record<string, {
        button: string,
        link: string
    }> = {
        '/': {
            button: "Adicionar à Estante",
            link: "/adicionar"
        }
    }

    const currentHeader = header[pathname] ?? {
        button: "Voltar",
        link: "/"
    }

    async function logout() {
        await fetch("/api/user/logout", {
            method: "POST"
        });

        navegacao.push("/login");
        navegacao.refresh();
    }

    return(
        <header className={style.header}>
            <h1 className={style.headerTitle}>Shelfbox API</h1>
            <div className={style.btns}>
                <Link href={currentHeader.link} className={style.headerAdd}>{currentHeader.button}</Link>
                <Link href={`/perfil/` + userID} className={style.headerAdd}>Perfil</Link>
                <button onClick={logout} className={`backgroundCTV ${style.headerAdd}`}>Sair</button>
            </div>
        </header>
    )
}