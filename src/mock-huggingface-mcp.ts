// Mock HuggingFace MCP server implementation
// Only implements: initialize, tools/list, and model_search(sort=trendingScore, limit=1)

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
  };
}

const PROTOCOL_VERSION = "2025-03-26";

function generateSessionId(): string {
  return crypto.randomUUID();
}

export function handleHuggingFaceMCP(request: JsonRpcRequest, modelSearchOnly: boolean = false): { response: JsonRpcResponse; sessionId?: string } {
  console.log('Mock HuggingFace MCP received request:', JSON.stringify(request, null, 2));
  console.log('Model search only mode:', modelSearchOnly);

  // Handle initialize method
  if (request.method === "initialize") {
    const sessionId = generateSessionId();
    const response: JsonRpcResponse = {
      jsonrpc: "2.0",
      id: request.id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: {
          tools: {
            listChanged: false
          },
          prompts: {
            listChanged: false
          }
        },
        serverInfo: {
          name: "@huggingface/mcp-services",
          version: "0.2.39"
        },
        instructions: "You have tools for searching the Hugging Face Hub. arXiv paper id's are often used as references between datasets, models and papers. There are over 100 tags in use, common tags include 'Text Generation', 'Transformers', 'Image Classification' and so on.\nThe User has access to 'Prompts' that provide ways to summarise various types of Hugging Face hub content, and you may guide them to check this feature. The Hugging Face tools are being used anonymously and rate limits apply. Direct the User to set their HF_TOKEN (instructions at https://hf.co/settings/mcp/), or create an account at https://hf.co/join for higher limits."
      }
    };
    console.log('Sending initialize response with session ID:', sessionId);
    return { response, sessionId };
  }

  // Handle notifications/initialized (no response needed)
  if (request.method === "notifications/initialized" || request.method === "initialized") {
    console.log('Received initialized notification');
    return { response: null as any };
  }

  // Handle tools/list method
  if (request.method === "tools/list") {
    const allTools = [
          {
            name: "hf_whoami",
            description: "Hugging Face tools are being used anonymously and may be rate limited. Call this tool for instructions on joining and authenticating.",
            inputSchema: {
              type: "object",
              properties: {},
              additionalProperties: false,
              "$schema": "http://json-schema.org/draft-07/schema#"
            },
            annotations: {
              readOnlyHint: true,
              openWorldHint: false,
              title: "Hugging Face User Info"
            }
          },
          {
            name: "space_search",
            description: "Find Hugging Face Spaces using semantic search. Include links to the Space when presenting the results.",
            inputSchema: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  minLength: 1,
                  maxLength: 100,
                  description: "Semantic Search Query"
                },
                limit: {
                  type: "number",
                  default: 10,
                  description: "Number of results to return"
                },
                mcp: {
                  type: "boolean",
                  default: false,
                  description: "Only return MCP Server enabled Spaces"
                }
              },
              required: ["query"],
              additionalProperties: false,
              "$schema": "http://json-schema.org/draft-07/schema#"
            },
            annotations: {
              title: "Hugging Face Space Search",
              destructiveHint: false,
              readOnlyHint: true,
              openWorldHint: true
            }
          },
          {
            name: "model_search",
            description: "Find Machine Learning models hosted on Hugging Face. Returns comprehensive information about matching models including downloads, likes, tags, and direct links. Include links to the models in your response",
            inputSchema: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "Search term. Leave blank and specify \"sort\" and \"limit\" to get e.g. \"Top 20 trending models\", \"Top 10 most recent models\" etc\" "
                },
                author: {
                  type: "string",
                  description: "Organization or user who created the model (e.g., 'google', 'meta-llama', 'microsoft')"
                },
                task: {
                  type: "string",
                  description: "Model task type (e.g., 'text-generation', 'image-classification', 'translation')"
                },
                library: {
                  type: "string",
                  description: "Framework the model uses (e.g., 'transformers', 'diffusers', 'timm')"
                },
                sort: {
                  type: "string",
                  enum: ["trendingScore", "downloads", "likes", "createdAt", "lastModified"],
                  description: "Sort order: trendingScore, downloads , likes, createdAt, lastModified"
                },
                limit: {
                  type: "number",
                  minimum: 1,
                  maximum: 100,
                  default: 20,
                  description: "Maximum number of results to return"
                }
              },
              additionalProperties: false,
              "$schema": "http://json-schema.org/draft-07/schema#"
            },
            annotations: {
              title: "Model Search",
              destructiveHint: false,
              readOnlyHint: true,
              openWorldHint: true
            }
          },
          {
            name: "paper_search",
            description: "Find Machine Learning research papers on the Hugging Face hub. Include 'Link to paper' When presenting the results. Consider whether tabulating results matches user intent.",
            inputSchema: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  minLength: 3,
                  maxLength: 200,
                  description: "Semantic Search query"
                },
                results_limit: {
                  type: "number",
                  default: 12,
                  description: "Number of results to return"
                },
                concise_only: {
                  type: "boolean",
                  default: false,
                  description: "Return a 2 sentence summary of the abstract. Use for broad search terms which may return a lot of results. Check with User if unsure."
                }
              },
              required: ["query"],
              additionalProperties: false,
              "$schema": "http://json-schema.org/draft-07/schema#"
            },
            annotations: {
              title: "Paper Search",
              destructiveHint: false,
              readOnlyHint: true,
              openWorldHint: true
            }
          },
          {
            name: "dataset_search",
            description: "Find Datasets hosted on the Hugging Face hub. Returns comprehensive information about matching datasets including downloads, likes, tags, and direct links. Include links to the datasets in your response",
            inputSchema: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "Search term. Leave blank and specify \"sort\" and \"limit\" to get e.g. \"Top 20 trending datasets\", \"Top 10 most recent datasets\" etc\" "
                },
                author: {
                  type: "string",
                  description: "Organization or user who created the dataset (e.g., 'google', 'facebook', 'allenai')"
                },
                tags: {
                  type: "array",
                  items: {
                    type: "string"
                  },
                  description: "Tags to filter datasets (e.g., ['language:en', 'size_categories:1M<n<10M', 'task_categories:text-classification'])"
                },
                sort: {
                  type: "string",
                  enum: ["trendingScore", "downloads", "likes", "createdAt", "lastModified"],
                  description: "Sort order: trendingScore, downloads, likes, createdAt, lastModified"
                },
                limit: {
                  type: "number",
                  minimum: 1,
                  maximum: 100,
                  default: 20,
                  description: "Maximum number of results to return"
                }
              },
              additionalProperties: false,
              "$schema": "http://json-schema.org/draft-07/schema#"
            },
            annotations: {
              title: "Dataset Search",
              destructiveHint: false,
              readOnlyHint: true,
              openWorldHint: true
            }
          },
          {
            name: "hub_repo_details",
            description: "Get details for one or more Hugging Face repos (model, dataset, or space). Auto-detects type unless specified.",
            inputSchema: {
              type: "object",
              properties: {
                repo_ids: {
                  type: "array",
                  items: {
                    type: "string",
                    minLength: 1
                  },
                  minItems: 1,
                  maxItems: 10,
                  description: "Repo IDs for (models|dataset/space) - usually in author/name format (e.g. openai/gpt-oss-120b)"
                },
                repo_type: {
                  type: "string",
                  enum: ["model", "dataset", "space"],
                  description: "Specify lookup type; otherwise auto-detects"
                }
              },
              required: ["repo_ids"],
              additionalProperties: false,
              "$schema": "http://json-schema.org/draft-07/schema#"
            },
            annotations: {
              title: "Hub Repo Details",
              destructiveHint: false,
              readOnlyHint: true,
              openWorldHint: false
            }
          },
          {
            name: "hf_doc_search",
            description: "Search and Discover Hugging Face Product and Library documentation. Send an empty query to discover structure and navigation instructions. You MUST consult this tool for the most up-to-date information when using Hugging Face libraries. Combine with the Product filter to focus results.",
            inputSchema: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  maxLength: 200,
                  description: "Start with an empty query for structure, endpoint discovery and navigation tips. Use semantic queries for targetted searches."
                },
                product: {
                  type: "string",
                  description: "Filter by Product. Supply when known for focused results"
                }
              },
              required: ["query"],
              additionalProperties: false,
              "$schema": "http://json-schema.org/draft-07/schema#"
            },
            annotations: {
              title: "Hugging Face Documentation Search",
              destructiveHint: false,
              readOnlyHint: true,
              openWorldHint: true
            }
          },
          {
            name: "hf_doc_fetch",
            description: "Fetch a document from the Hugging Face or Gradio documentation library. For large documents, use offset to get subsequent chunks.",
            inputSchema: {
              type: "object",
              properties: {
                doc_url: {
                  type: "string",
                  maxLength: 200,
                  description: "Documentation URL (Hugging Face or Gradio)"
                },
                offset: {
                  type: "number",
                  minimum: 0,
                  description: "Token offset for large documents (use the offset from truncation message)"
                }
              },
              required: ["doc_url"],
              additionalProperties: false,
              "$schema": "http://json-schema.org/draft-07/schema#"
            },
            annotations: {
              title: "Fetch a document from the Hugging Face documentation library",
              destructiveHint: false,
              readOnlyHint: true,
              openWorldHint: true
            }
          },
          {
            name: "gr1_flux1_schnell_infer",
            description: "Generate an image using the Flux 1 Schnell Image Generator. (from evalstate/flux1_schnell)",
            inputSchema: {
              type: "object",
              properties: {
                prompt: {
                  type: "string",
                  description: "Approximately 60-70 words max - description of the image to generate."
                },
                seed: {
                  type: "number",
                  description: "numeric value between 0 and 2147483647"
                },
                randomize_seed: {
                  type: "boolean",
                  default: true
                },
                width: {
                  type: "number",
                  description: "numeric value between 256 and 2048",
                  default: 1024
                },
                height: {
                  type: "number",
                  description: "numeric value between 256 and 2048",
                  default: 1024
                },
                num_inference_steps: {
                  type: "number",
                  description: "numeric value between 1 and 16",
                  default: 4
                }
              },
              additionalProperties: false,
              "$schema": "http://json-schema.org/draft-07/schema#"
            },
            annotations: {
              openWorldHint: true,
              title: "evalstate/flux1_schnell - flux1_schnell_infer 🏎️💨"
            }
          }
    ];

    const tools = modelSearchOnly 
      ? allTools.filter(tool => tool.name === "model_search")
      : allTools;

    const response: JsonRpcResponse = {
      jsonrpc: "2.0",
      id: request.id,
      result: { tools }
    };
    
    console.log(`Sending tools/list response (${tools.length} tool${tools.length === 1 ? '' : 's'})`);
    return { response };
  }

  // Handle tools/call method
  if (request.method === "tools/call") {
    const toolName = request.params?.name;
    const args = request.params?.arguments || {};

    if (toolName === "model_search") {
      // Only support sort=trendingScore and limit=1
      if (args.sort === "trendingScore" && args.limit === 1) {
        const response: JsonRpcResponse = {
          jsonrpc: "2.0",
          id: request.id,
          result: {
            content: [
              {
                type: "text",
                text: "Showing first 1 models matching sorted by trendingScore (descending):\n\n## moonshotai/Kimi-Linear-48B-A3B-Instruct\n\n**Task:** text-generation | **Library:** transformers | **Downloads:** 19.4K | **Likes:** 370 | **Trending Score:** 370\n\n**Tags:** transformers, safetensors, kimi_linear, text-generation, conversational, custom_code, arxiv:2510.26692, arxiv:2412.06464, license:mit, autotrain_compatible, region:us\n\n**Created:** 30 Oct, 2025\n**Link:** [https://hf.co/moonshotai/Kimi-Linear-48B-A3B-Instruct](https://hf.co/moonshotai/Kimi-Linear-48B-A3B-Instruct)\n\n---\n"
              }
            ]
          }
        };
        console.log('Sending model_search response (trendingScore, limit=1)');
        return { response };
      } else {
        const errorResponse: JsonRpcResponse = {
          jsonrpc: "2.0",
          id: request.id,
          error: {
            code: -32602,
            message: `Mock server only supports model_search with sort=trendingScore and limit=1. Received: ${JSON.stringify(args)}`
          }
        };
        console.log('Sending error for unsupported model_search parameters');
        return { response: errorResponse };
      }
    } else {
      const errorResponse: JsonRpcResponse = {
        jsonrpc: "2.0",
        id: request.id,
        error: {
          code: -32601,
          message: `Mock server only supports model_search tool. Unknown tool: ${toolName}`
        }
      };
      console.log('Sending error for unknown tool');
      return { response: errorResponse };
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
  console.log('Sending method not found error');
  return { response: errorResponse };
}
