'use client';

import Link from 'next/link'
import { useRouter } from 'next/navigation';
import { useEffect, useState } from "react";
import styles from './home.module.scss';
import input from './styles/input.module.scss'
import { Logs, LogWithUser } from "@/types/Logs";
import LogPreview from './components/log-preview/LogPreview';
import OtherLogPreview from './components/other-logs-preview/OtherLogsPreview';
import ModalConfirm from './components/modal/modalConfirm';
import { VT323 } from 'next/font/google';
import { FaMagnifyingGlass } from "react-icons/fa6";

const VT = VT323({
    weight: "400",
    subsets: ['latin'],
})

export default function Home() {
  const navegacao = useRouter()
  const [id, setId] = useState<number | null>(null);
  const [logs, setLogs] = useState<Logs[]>([]);
  const [otherLogs, setOtherLogs] = useState<LogWithUser[]>([])

  async function loadLogsByUser(id: number | null){
    if(!id) {
      console.error("Nenhum id fornecido!")
      return
    }
    const response = await fetch("/api/logs/user/" + String(id));
    const data = await response.json();

    //console.log(data)

    setLogs(data);
  }

  async function loadLogsFromOthers(id: number | null){
    if(!id) {
      console.error("Nenhum id fornecido!")
      return
    }

    const response = await fetch("/api/logs/others/" + String(id));
    const data = await response.json();

    console.log(data)

    setOtherLogs(data);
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

        await loadLogsByUser(Number(dados.usuario.id));
        await loadLogsFromOthers(Number(dados.usuario.id));
    }

    verificarLogin();
  }, []);

  return (
    <main className={`${styles.main} ${VT.className}`}>
      <div className={styles.logsContainer}>
        <div className={styles.logHeader}>
          <h1 className={styles.logsTitle}>Seus Jogos</h1>
          <form className={`${input.group} ${styles.search}`}>
            <input type='text' className={`${input.input} ${styles.input}`}/>
            <button className={`${styles.logSearch}`}><FaMagnifyingGlass/></button>
          </form>
        </div>
        <div className={styles.logs}>
          {
            logs.map((log) => (
              <LogPreview log={log} setLogs={setLogs} key={log.id}/>
            )
          )}
        </div>
      </div>
      <div className={styles.lastLogs}>
        <div className={styles.logHeader}>
          <h1 className={styles.logsTitle}>Últimos Logs</h1>
        </div>
        <div className={styles.logs}>
          {
            otherLogs.map((log) => (
              <OtherLogPreview log={log} setLogs={setOtherLogs} key={log.id}/>
            )
          )}
        </div>
      </div>
    </main>
  );
}
