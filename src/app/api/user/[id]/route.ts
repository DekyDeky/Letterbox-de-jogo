import { NextResponse } from "next/server";
import { selectUserById } from "@/logRepository/userRepository";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const userId = Number(id);

        const user = await selectUserById(userId);
        return NextResponse.json(user)
    } catch (error) {
        console.error(error);
        return NextResponse.json(
            { error: "unhe" },
            { status: 500 }
        );
    }
}
