import { Hono } from "hono";
import { StreamableHTTPTransport } from "@hono/mcp";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { toFetchResponse, toReqRes } from "fetch-to-node";
import testMcp from "./test-mcp";
import { handleMinimalMCP } from "./minimal-mcp";
import { handleHuggingFaceMCP } from "./mock-huggingface-mcp";

const app = new Hono<{ Bindings: Env }>();

app.onError((err, c) => {
  console.error('Hono onError handler caught exception:', err);
  console.error('Stack:', err.stack);
  
  return c.json({
    error: 'Internal Server Error',
    message: err.message,
    stack: err.stack,
    name: err.name,
    cause: err.cause,
  }, 500);
});

app.all("/mcp", async (c) => {
  const transport = new StreamableHTTPTransport();
  await testMcp.connect(transport);
  return transport.handleRequest(c);
});

app.post("/alt", async (c) => {
  try {
    const body = await c.req.json();
    console.log('Received request on /alt:', JSON.stringify(body, null, 2));
    
    const response = handleMinimalMCP(body);
    
    if (response === null) {
      // Notification - no response needed, return 204
      return c.body(null, 204);
    }
    
    return c.json(response);
  } catch (err) {
    console.error('Error in /alt handler:', err);
    return c.json({
      jsonrpc: "2.0",
      id: null,
      error: {
        code: -32700,
        message: "Parse error",
        data: err instanceof Error ? err.message : String(err)
      }
    }, 400);
  }
});

app.post("/mhart", async (c) => {
  try {
    const { req, res } = toReqRes(c.req.raw);
    
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined, // Stateless
    });
    
    await testMcp.connect(transport);
    await transport.handleRequest(req, res, await c.req.json());
    
    res.on('close', () => {
      console.log('Request closed on /mhart');
      transport.close();
    });
    
    return toFetchResponse(res);
  } catch (err) {
    console.error('Error in /mhart handler:', err);
    return c.json({
      jsonrpc: "2.0",
      id: null,
      error: {
        code: -32603,
        message: "Internal server error",
        data: err instanceof Error ? err.message : String(err)
      }
    }, 500);
  }
});

app.post("/alt-hf", async (c) => {
  try {
    const body = await c.req.json();
    const modelSearchOnly = c.req.query('model-search-only') !== undefined;
    
    console.log('Received request on /alt-hf:', JSON.stringify(body, null, 2));
    console.log('Query parameter model-search-only:', modelSearchOnly);
    
    const { response, sessionId } = handleHuggingFaceMCP(body, modelSearchOnly);
    
    if (!response) {
      // Notification - no response needed, return 204
      return c.body(null, 204);
    }
    
    // If we have a session ID (from initialize), set the header
    if (sessionId) {
      return c.json(response, 200, {
        'Mcp-Session-Id': sessionId
      });
    }
    
    return c.json(response);
  } catch (err) {
    console.error('Error in /alt-hf handler:', err);
    return c.json({
      jsonrpc: "2.0",
      id: null,
      error: {
        code: -32700,
        message: "Parse error",
        data: err instanceof Error ? err.message : String(err)
      }
    }, 400);
  }
});

app.post("/encode", async (c) => {
  const data = await c.req.text();
  const uuid = crypto.randomUUID();
  await c.env.GMAD_STORAGE.put(uuid, data, { expirationTtl: 3600 });
  return c.json({ encodedString: uuid });
});

app.notFound(async (c) => {
  const requestUrl = new URL(c.req.url);
  const assetUrl = new URL("/404.html", requestUrl);
  const assetResponse = await c.env.ASSETS.fetch(assetUrl);
  if (!assetResponse.ok) {
    return c.text("404 Not Found", 404);
  }
  const markup = await assetResponse.text();

  return c.html(markup, 404);
});

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      return await app.fetch(request, env, ctx);
    } catch (err) {
      console.error('Global fetch handler caught exception:', err);
      console.error('Stack:', err instanceof Error ? err.stack : 'No stack trace available');
      
      return new Response(JSON.stringify({
        error: 'Internal Server Error',
        message: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
        name: err instanceof Error ? err.name : undefined,
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }
};
