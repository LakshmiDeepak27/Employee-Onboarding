import { Router, type Request, type Response } from "express";
import {
  SERVER_NAME,
  SERVER_VERSION,
  PROTOCOL_VERSION,
  TOOLS,
  handleToolCall,
} from "../mcp/server.js";

export const mcpRouter = Router();

// 1. Health & Server Status
mcpRouter.get("/status", (_req: Request, res: Response) => {
  res.json({
    status: "ONLINE",
    server: SERVER_NAME,
    version: SERVER_VERSION,
    protocolVersion: PROTOCOL_VERSION,
    toolsCount: TOOLS.length,
    tools: TOOLS.map((t) => t.name),
  });
});

// 2. Tools List Endpoint
mcpRouter.get("/tools", (_req: Request, res: Response) => {
  res.json({
    jsonrpc: "2.0",
    id: "tools-list",
    result: {
      protocolVersion: PROTOCOL_VERSION,
      serverInfo: {
        name: SERVER_NAME,
        version: SERVER_VERSION,
      },
      tools: TOOLS,
    },
  });
});

// 3. JSON-RPC 2.0 Handler (Single & Batch)
mcpRouter.post("/", async (req: Request, res: Response) => {
  const body = req.body;

  if (!body || typeof body !== "object") {
    res.status(400).json({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error: Invalid JSON payload" },
    });
    return;
  }

  // Handle single JSON-RPC request
  const processRequest = async (rpc: any) => {
    const id = rpc?.id ?? null;
    const method = rpc?.method;
    const params = rpc?.params ?? {};

    if (!method) {
      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32600, message: "Invalid Request: missing method" },
      };
    }

    if (method === "initialize") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
          capabilities: { tools: {} },
        },
      };
    }

    if (method === "notifications/initialized") {
      return null; // notification returns no content
    }

    if (method === "tools/list") {
      return {
        jsonrpc: "2.0",
        id,
        result: { tools: TOOLS },
      };
    }

    if (method === "tools/call") {
      const toolName = params?.name;
      const toolArgs = params?.arguments ?? {};

      if (!toolName) {
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: "Invalid params: missing tool name" },
        };
      }

      try {
        const toolResult = await handleToolCall(toolName, toolArgs);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(toolResult, null, 2),
              },
            ],
            data: toolResult,
          },
        };
      } catch (err: any) {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [
              {
                type: "text",
                text: err?.message || "Tool execution failed",
              },
            ],
          },
        };
      }
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  };

  if (Array.isArray(body)) {
    const results = (await Promise.all(body.map(processRequest))).filter(Boolean);
    res.json(results);
    return;
  }

  const result = await processRequest(body);
  if (result === null) {
    res.status(204).end();
    return;
  }

  res.json(result);
});
