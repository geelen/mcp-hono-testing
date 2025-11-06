// Minimal MCP server implementation with just an echo tool
// Using raw JSONRPC 2.0 without libraries to debug connection issues

interface JsonRpcRequest {
  jsonrpc: string;
  id?: string | number;
  method: string;
  params?: any;
}

interface JsonRpcResponse {
  jsonrpc: string;
  id?: string | number;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

interface JsonRpcNotification {
  jsonrpc: string;
  method: string;
  params?: any;
}

const PROTOCOL_VERSION = "2025-03-26";

export function handleMinimalMCP(request: JsonRpcRequest): JsonRpcResponse | JsonRpcNotification | null {
  console.log('Minimal MCP received request:', JSON.stringify(request, null, 2));

  // Handle initialize method
  if (request.method === "initialize") {
    const response: JsonRpcResponse = {
      jsonrpc: "2.0",
      id: request.id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: {
          tools: {}
        },
        serverInfo: {
          name: "minimal-mcp-test",
          version: "0.0.1"
        }
      }
    };
    console.log('Sending initialize response:', JSON.stringify(response, null, 2));
    return response;
  }

  // Handle initialized notification (no response needed)
  if (request.method === "notifications/initialized" || request.method === "initialized") {
    console.log('Received initialized notification');
    return null;
  }

  // Handle tools/list method
  if (request.method === "tools/list") {
    const response: JsonRpcResponse = {
      jsonrpc: "2.0",
      id: request.id,
      result: {
        tools: [
          {
            name: "echoback",
            description: "Echoes back the input message",
            inputSchema: {
              type: "object",
              properties: {
                message: {
                  type: "string",
                  description: "The message to echo back"
                }
              },
              required: ["message"]
            }
          }
        ]
      }
    };
    console.log('Sending tools/list response:', JSON.stringify(response, null, 2));
    return response;
  }

  // Handle tools/call method
  if (request.method === "tools/call") {
    const toolName = request.params?.name;
    const args = request.params?.arguments || {};

    if (toolName === "echoback") {
      const message = args.message || "";
      const response: JsonRpcResponse = {
        jsonrpc: "2.0",
        id: request.id,
        result: {
          content: [
            {
              type: "text",
              text: `Echo: ${message}`
            }
          ]
        }
      };
      console.log('Sending tools/call response:', JSON.stringify(response, null, 2));
      return response;
    } else {
      const errorResponse: JsonRpcResponse = {
        jsonrpc: "2.0",
        id: request.id,
        error: {
          code: -32601,
          message: `Unknown tool: ${toolName}`
        }
      };
      console.log('Sending error response:', JSON.stringify(errorResponse, null, 2));
      return errorResponse;
    }
  }

  // Unknown method
  const errorResponse: JsonRpcResponse = {
    jsonrpc: "2.0",
    id: request.id,
    error: {
      code: -32601,
      message: `Method not found: ${request.method}`
    }
  };
  console.log('Sending method not found error:', JSON.stringify(errorResponse, null, 2));
  return errorResponse;
}
