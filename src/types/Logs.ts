export type LogWithUser = Logs & {
    username: string | null;
};

export type Logs = {
    id: number,
    jogo: string,
    data_termino: string | null,
    ultima_vez: string,
    analise: string,
    nota: number,
    status: string,
    id_user: number
}