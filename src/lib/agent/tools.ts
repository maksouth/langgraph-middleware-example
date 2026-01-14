import { tool } from "langchain";
import { z } from "zod";

export const getTime = tool(
    async () => {
        return new Date().toISOString();
    },
    {
        name: "get_time",
        description: "Get the current time in ISO format"
    }
)

export const addMinutes = tool(
    async ({ iso, minutes}) => {
        const date = new Date(iso);
        date.setMinutes(date.getMinutes() + Number(minutes));
        return date.toISOString();
    },
    {
        name: "add_minutes",
        description: "Add minutes to an ISO timestamp",
        schema: z.object({
            iso: z.string().describe("ISO timestamp"),
            minutes: z.string().describe("Number of minutes to add"),
        })
    }
)