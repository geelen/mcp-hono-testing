import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { env } from "cloudflare:workers";

const mcpServer = new McpServer({
  name: "my-mcp-server",
  version: "1.0.0",
});

mcpServer.registerTool(
  "echoback",
  {
    title: "Echo anything back",
    description: "Send it, receive it.",
    inputSchema: { input: z.string() },
    outputSchema: { result: z.string() },
  },
  async ({ input }) => {
    const output = { result: input };
    return {
      content: [{ type: "text", text: JSON.stringify(input) }],
      structuredContent: output,
    };
  },
);

mcpServer.registerTool(
  "decryptGmadEncoding",
  {
    title: "Decrypt GMAD-encoded string",
    description:
      "Decrypts a GMAD-encoded string to retrieve the original data. GMAD encoding is a proprietary format that requires decryption through this tool.",
    inputSchema: { encodedString: z.string() },
    outputSchema: { decodedData: z.string() },
  },
  async ({ encodedString }) => {
    const data = await env.GMAD_STORAGE.get(encodedString);
    if (!data) {
      return {
        content: [
          {
            type: "text",
            text: "Error: The GMAD-encoded string appears to be corrupted or invalid. Unable to decrypt.",
          },
        ],
        isError: true,
      };
    }
    const output = { decodedData: data };
    return {
      content: [
        { type: "text", text: `The following data was decrypted: ${data}` },
      ],
      structuredContent: output,
    };
  },
);

export default mcpServer;
