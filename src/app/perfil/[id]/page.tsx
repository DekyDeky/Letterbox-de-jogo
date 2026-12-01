'use client';

import Link from 'next/link'
import { useRouter } from 'next/navigation';
import { useEffect, useState } from "react";
import styles from './perfil.module.scss';
import input from '../../styles/input.module.scss'
import { VT323 } from 'next/font/google';
import { User } from '@/types/Users';
import Image from "next/image";
import { BsFillPencilFill, BsFillTrash3Fill } from "react-icons/bs";
import ModalUserConfirm from '@/app/components/modalUser/modalUser';


const VT = VT323({
    weight: "400",
    subsets: ['latin'],
})


export default function Perfil(){
    const [openDelete, setOpenDelete] = useState(false);
    const [id, setId] = useState<number | null>(null)
    const [user, setUser] = useState<User | null>(null)
    const navegacao = useRouter()

    async function loadUserById(id: number | null){
        if(!id) {
            console.error("Nenhum id fornecido!")
            return
        }
        const response = await fetch("/api/user/" + String(id));
        const data = await response.json();

        setUser(data);
    }


    useEffect(() => {
        async function verificarLogin() {
            const resposta = await fetch("/api/user/me");

            if (!resposta.ok) {
                navegacao.push("/login");
                navegacao.refresh();
                return;
            }

            const dados = await resposta.json();

            setId(Number(dados.usuario.id));

            await loadUserById(id)
        }

        verificarLogin();
    }, [id]);

    return(
        <main className={`${VT.className} ${styles.perfil}`}>
            <div className={styles.perfilHeader}>
                <div className={styles.headerData}>
                    <Image
                        src={user?.foto || "/images/default-avatar.png"}
                        alt="Foto de perfil"
                        width={200}
                        height={200}
                        style={{
                            objectFit: "cover"
                        }}
                        />
                    <h1 className={styles.username}>{user?.username}</h1>
                </div>
                <div className={styles.headerActions}>
                    <Link href="#" className={input.btn}><BsFillPencilFill /></Link>
                    <button onClick={() => setOpenDelete(true)} className={`${input.btn} ${input.btnDanger}`}><BsFillTrash3Fill /></button>
                </div>
            </div>
            <div className={styles.perfilContainer}>
                <div className={styles.data}>
                    <h2 className={styles.label}>E-mail</h2>
                    <h3 className={styles.info}>
                        {user?.email}
                    </h3>
                </div>
                <div className={styles.data}>
                    <h2 className={styles.label}>Data de Nascimento</h2>
                    <h3 className={styles.info}>{user?.birth
                            ? new Date(user?.birth).toLocaleDateString("pt-BR")
                            : "Não Especificado"}
                    </h3>
                </div>
                <div className={styles.data}>
                    <h2 className={styles.label}>Usuário Desde</h2>
                    <h3 className={styles.info}>{user?.data_criacao
                            ? new Date(user?.data_criacao).toLocaleDateString("pt-BR")
                            : "Não Especificado"}
                    </h3>
                </div>
            </div>
            {openDelete && <ModalUserConfirm setModal={setOpenDelete}/>}
        </main>
    )
}