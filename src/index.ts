import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import * as fs from "fs/promises";
import { Dirent } from "fs";
import * as path from "path";

const server = new McpServer({
  name: "file-manager",
  version: "1.0.0",
});

// 파일 읽기
server.tool(
  "read_file",
  "파일 내용을 읽습니다",
  { file_path: z.string().describe("읽을 파일의 경로") },
  async ({ file_path }) => {
    const content = await fs.readFile(file_path, "utf-8");
    return { content: [{ type: "text", text: content }] };
  }
);

// 파일 쓰기
server.tool(
  "write_file",
  "파일에 내용을 씁니다",
  {
    file_path: z.string().describe("쓸 파일의 경로"),
    content: z.string().describe("파일에 쓸 내용"),
  },
  async ({ file_path, content }) => {
    await fs.mkdir(path.dirname(file_path), { recursive: true });
    await fs.writeFile(file_path, content, "utf-8");
    return { content: [{ type: "text", text: `파일 저장 완료: ${file_path}` }] };
  }
);

// 디렉토리 목록 조회
server.tool(
  "list_directory",
  "디렉토리의 파일 목록을 조회합니다",
  { dir_path: z.string().describe("조회할 디렉토리 경로") },
  async ({ dir_path }) => {
    const entries = await fs.readdir(dir_path, { withFileTypes: true });
    const list = entries.map((e: Dirent) => `${e.isDirectory() ? "[DIR]" : "[FILE]"} ${e.name}`).join("\n");
    return { content: [{ type: "text", text: list || "(비어 있음)" }] };
  }
);

// 파일 삭제
server.tool(
  "delete_file",
  "파일을 삭제합니다",
  { file_path: z.string().describe("삭제할 파일의 경로") },
  async ({ file_path }) => {
    await fs.unlink(file_path);
    return { content: [{ type: "text", text: `파일 삭제 완료: ${file_path}` }] };
  }
);

// 파일 정보 조회
server.tool(
  "file_info",
  "파일의 크기, 수정일 등 메타정보를 조회합니다",
  { file_path: z.string().describe("조회할 파일의 경로") },
  async ({ file_path }) => {
    const stat = await fs.stat(file_path);
    const info = [
      `경로: ${file_path}`,
      `크기: ${stat.size} bytes`,
      `타입: ${stat.isDirectory() ? "디렉토리" : "파일"}`,
      `생성일: ${stat.birthtime.toLocaleString("ko-KR")}`,
      `수정일: ${stat.mtime.toLocaleString("ko-KR")}`,
    ].join("\n");
    return { content: [{ type: "text", text: info }] };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
