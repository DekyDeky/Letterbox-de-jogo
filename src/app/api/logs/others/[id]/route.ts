import { NextResponse } from "next/server";
import { selectAllLogs, SelectAllLogsFromOther } from "@/logRepository/logRepository";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const idUser = Number(id);
        const logs = await SelectAllLogsFromOther(idUser);
        return NextResponse.json(logs)
    } catch (error) {
        console.error(error);
        return NextResponse.json(
            { error: "Não foi possivel ler os Logs" },
            { status: 500 }
        );
    }
}
