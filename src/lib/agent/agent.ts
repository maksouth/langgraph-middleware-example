import { ChatOpenAI} from "@langchain/openai";
import { createAgent, summarizationMiddleware, humanInTheLoopMiddleware } from "langchain";
import { getTime, addMinutes } from "./tools";
import { getSqliteCheckpointer } from "./checkpointer";

export async function createChatAgent() { 
    const model = new ChatOpenAI({
        model: "gpt-4o-mini",
        temperature: 0,
    });

    const checkpointer = await getSqliteCheckpointer();

    return createAgent({
        model: model,
        tools: [getTime, addMinutes],
        systemPrompt: `You are a helpful assistant that can use the following tools to help the user.
        If a question requires knowing the current time or doing time arithmetic, you MUST use the provided tools.
        Skip and let user know if question is related to other topics.
        `,
        checkpointer,
        middleware: [
            summarizationMiddleware({
                model: model,
                trigger: {
                    tokens: 4000,
                    messages: 10,
                },
                keep: {
                    messages: 20,
                }
            }),
            humanInTheLoopMiddleware({
                interruptOn: {
                    "add_minutes": {
                        allowedDecisions: ["approve", "edit", "reject"],
                        description: (toolCall, state, runtime) => {
                            return `Time calculation requires approval.`
                        },
                        argsSchema: {
                            iso: { type: "string", description: "ISO timestamp" },
                            minutes: { type: "string", description: "Number of minutes to add" },
                        }
                    },
                    "get_time": false
                },
                descriptionPrefix: "Tool execution requires approval",
            })
        ]
    })
}