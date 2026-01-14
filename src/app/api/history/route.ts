import { NextRequest, NextResponse } from "next/server";
import { getSqliteCheckpointer } from "@/lib/agent/checkpointer";
import type { BaseMessage } from "@langchain/core/messages";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const threadId = searchParams.get("threadId");

    if (!threadId) {
        return NextResponse.json({ error: "Missing threadId" }, { status: 400 });
    }


    console.log("THREAD ID", threadId);
    const checkpointer = await getSqliteCheckpointer();

    const config = {
        configurable: {
            thread_id: threadId,
        }
    }

    const history = await checkpointer.list(config);

    console.log("HISTORY", JSON.stringify(history, null, 2));
    return NextResponse.json({ history });
}