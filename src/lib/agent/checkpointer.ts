import path from "node:path";
import fs from "node:fs";
import { SqliteSaver } from "@langchain/langgraph-checkpoint-sqlite";

let saver: SqliteSaver | null = null;

export async function getSqliteCheckpointer() {
    if (saver) return saver;

    const dir = path.join(process.cwd(), ".data");
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

    const dbPath = path.join(dir, "langgraph.sqlite");

    saver = await SqliteSaver.fromConnString(dbPath);
    return saver;
}