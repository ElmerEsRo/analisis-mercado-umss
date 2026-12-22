import { spawn } from "node:child_process";
import { resolve } from "node:path";
const servidor = spawn(process.execPath, [
  resolve("node_modules/next/dist/bin/next"), "dev", "--webpack", "--hostname", "127.0.0.1", "--port", "3000"
], { stdio:"inherit", env: { ...process.env, ADMIN_PASSWORD:"admin", DATABASE_URL:"", TSS_LOCAL_DIR:resolve(".local/demo") } });
servidor.on("exit", code=>{process.exitCode=code??0});
