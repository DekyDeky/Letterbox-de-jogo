import { unlink } from "fs/promises";
import path from "path";

export async function deleteUserPhoto(foto: string | null): Promise<void> {
    if (!foto) return;

    const nomeArquivo = path.basename(foto);

    const caminho = path.join(
        process.cwd(),
        "public",
        "uploads",
        "avatars",
        nomeArquivo
    );

    try {
        await unlink(caminho);
    } catch (erro: any) {
        if (erro.code !== "ENOENT") {
            throw erro;
        }
    }
}