'use client'
import Link from 'next/link'
import { useState } from 'react';
import { LogWithUser } from "@/types/Logs";
import styles from './OtherLogs.module.scss';
import { BsFillTrash3Fill, BsFillPencilFill } from "react-icons/bs";
import ModalConfirm from '../modal/modalConfirm';

interface LogPreviewProps {
    log: LogWithUser;
    setLogs: React.Dispatch<React.SetStateAction<LogWithUser[]>>
}

export default function OtherLogPreview({log, setLogs}: LogPreviewProps){
    const [openDelete, setOpenDelete] = useState(false);

    return(
        <div className={styles.log} key={log.id}>
            <div className={styles.logHeader}>
                <h1 className={styles.logGame}>{log.jogo}</h1>
                <h4>{log.nota} / 10</h4>
            </div>
            <div className={styles.logContainer}>
                <div className={styles.logStats}>     
                    <div>
                        <h3>Última vez Jogado</h3>
                        <h4>{log?.ultima_vez
                        ? new Date(log.ultima_vez).toLocaleDateString("pt-BR")
                        : ""}
                        </h4>
                    </div>
                    <div>
                        <h3>Terminou Em</h3>
                        <h4>{log?.data_termino
                        ? new Date(log.data_termino).toLocaleDateString("pt-BR")
                        : "Não Especificado"}
                        </h4>
                    </div>                   
                    <div>
                        <h3>Status</h3>
                        <h4>{log.status}</h4>
                    </div>
                    <div>
                        <h3>Usuário(a)</h3>
                        <h4>{log.username}</h4>
                    </div>
                </div>
            </div>
        </div>
    )
}