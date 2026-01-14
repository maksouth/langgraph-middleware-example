import { NextRequest, NextResponse } from "next/server";
import { createChatAgent } from "@/lib/agent/agent";
import { Command } from "@langchain/langgraph";
import type { HITLRequest, HITLResponse, Interrupt } from "langchain";

export const runtime = "nodejs";


export async function POST(req: NextRequest) {
    const { message, threadId, decisions, isResume } = await req.json();


    console.log("MESSAGE", message);
    console.log("THREAD ID", threadId);

    if (!threadId) {
        return NextResponse.json({ error: "Missing threadId" }, { status: 400 })
    }

    const agent = await createChatAgent();

    const config = {
        configurable: {
            thread_id: threadId,
        }
    };

    if (isResume && decisions) {
        const resume: HITLResponse = {
            decisions: decisions
        };

        const result = await agent.invoke(
            new Command({resume}),
            config
        );

        console.log("RESUME RESULT", JSON.stringify(result, null, 2));

        return NextResponse.json({
            response: result.messages[result.messages.length - 1].content,
            interrupted: false,
        })
    }

    if (!message) {
        return NextResponse.json({ error: "Missing message" }, { status: 400 })
    }

    const result = await agent.invoke({
        messages: [
            {
                role: "user",
                content: message,
            }
        ],
    },
    config)

    if (result.__interrupt__ && result.__interrupt__.length) {
        const interrupt = result.__interrupt__[0] as Interrupt;
        const hitlRequest = interrupt.value as HITLRequest;

        return NextResponse.json({
            interrupted: true,
            hitlRequest: {
                actionRequests: hitlRequest.actionRequests,
                reviewConfigs: hitlRequest.reviewConfigs,
            },
            message: "Agent is waiting for human input",
        })
    }

    console.log("RESULT", JSON.stringify(result, null, 2));

    return NextResponse.json({
        response: result.messages[result.messages.length - 1].content,
        interrupted: false,
    })
}