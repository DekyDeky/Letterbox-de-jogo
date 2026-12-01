'use client'
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import style from './modalUser.module.scss'
import input from '@/app/styles/input.module.scss'
import { Logs } from "@/types/Logs";
import { BsXSquare, BsXSquareFill } from "react-icons/bs";
import { VT323 } from 'next/font/google'

const VT = VT323({
    weight: "400",
    subsets: ['latin'],
})

interface modalProps {
    setModal : React.Dispatch<React.SetStateAction<boolean>>
}

export default function ModalUserConfirm({ setModal } : modalProps){
    const [isHoveredX, setIsHoveredX] = useState(false);
    const [senha, setSenha] = useState("");
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState("");
    
    const navegacao = useRouter()
    

    async function handleDelete(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        console.log("AWA")

        if (enviando) return;

        setEnviando(true);
        setErro("");

        try {

            
            const response = await fetch(`/api/user`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ password: senha })
            });
            
            const resultado = await response.json();
            
            if (!response.ok) {
                setErro(resultado.erro || 'Erro ao tentar remover a conta.');
                return;
            }

            navegacao.push("/login");
            navegacao.refresh();
            return;
        } catch {
            setErro('Não foi possível excluir a conta.');
        } finally {
            setEnviando(false);
        }
    } 

    return(
        <div className={style.bgContainer}> 
            <div className={style.modalContainer}>
                <header className={style.modalHeader}>
                    <p className={style.title}>Confirmar Ação</p>  
                    <button className={style.xContainer}
                    onMouseEnter={() => setIsHoveredX(true)}
                    onMouseLeave={() => setIsHoveredX(false)}
                    onClick={() => setModal(false)}
                    >
                    {isHoveredX ? <BsXSquareFill/> : <BsXSquare/> }    
                    </button> 
                </header>
                <form onSubmit={handleDelete}> 
                <main className={style.modalMain}>
                    <h2>Tem certeza que deseja apagar sua conta?</h2>
                    <div className={input.group}>
                        <label className={input.label}>Confirme com sua senha</label>
                        <input type="password" className={input.input} value={senha} onChange={(e) => setSenha(e.target.value)} required/>

                        {erro && (
                            <p className={input.error}>
                                {erro}
                            </p>
                        )}
                    </div>
                </main>
                <footer className={style.modalFooter}>
                    <div className={style.buttons}>
                        <button className={`${VT.className} ${input.btn}`} onClick={() => setModal(false)}>Não</button>
                        <button className={`${VT.className} ${input.btn}`} type='submit' disabled={enviando}>{enviando ? "Excluindo..." : "Sim"}</button>
                    </div>
                </footer>
                </form>
            </div>
        </div>
    )
}
