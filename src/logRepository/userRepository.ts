import db from '@/lib/db';
import { User } from '@/types/Users';
import { deleteAllLogsFromUser } from './logRepository';

const bcrypt = require('bcrypt');
const saltRounds = 10;

export async function selectAllUsers(): Promise<User[]> {
    const [rows] = await db.query(
        "SELECT id_user AS id, username, birth, email, data_criacao, foto FROM users ORDER BY id_user DESC"
    );

    return rows as User[];
}

export async function selectUserById(id: number): Promise<User | null> {
    const [row] = await db.query(
        "SELECT id_user AS id, username, birth, email, password, data_criacao, foto FROM users WHERE id_user = ?",
        [id]
    );

    const logs = row as User[];

    return logs[0] ?? null;
}

export async function deleteUser(id: number): Promise<void> {
    const conexao = await db.getConnection();

    try {
        await conexao.beginTransaction();

        await deleteAllLogsFromUser(id);
        
        await db.query(
            "DELETE FROM users WHERE id_user = ?",
            [id]
        );

        await conexao.commit();
    } catch (erro) {
        await conexao.rollback();
        throw erro;

    } finally {
        conexao.release();
    }
}

export async function updateUser(id: number, data: Partial<User>): Promise<void> {
    await db.query(
        "UPDATE user SET username = ?, birth = ?, email = ? WHERE id_user = ?",
        [
            data.username,
            data.birth ? data.birth.split("T")[0] : null,
            data.email,
            id
        ]
    );
}

export async function updateUserPassword(id: number, data: Partial<User>): Promise<void> {
    await db.query(
        "UPDATE user SET password = ? WHERE id_user = ?",
        [
            data.password,
            id
        ]
    );
}


export async function PostUser(user: Omit<User, "id" | "data_criacao">){

    const newPassword = await bcrypt.hash(user.password, saltRounds);
    const dataCriacao = new Date();

    await db.query(
        "INSERT INTO users (username, birth, email, password, data_criacao, foto) VALUES (?, ?, ?, ?, ?, ?)",
        [user.username, user.birth, user.email, newPassword, dataCriacao, user.foto]
    );
}

export async function Login(username: string) {
    const [rows] = await db.query(
        "SELECT id_user, username, password FROM users WHERE username = ?",
        [username]
    );

    const row = (rows as {
        id_user: number;
        username: string;
        password: string;
    }[])[0];

    return row ?? null;
}