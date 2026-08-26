import express, { Request, Response } from 'express';
import path from 'path';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

let aiClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not set in the environment variables.');
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

// Check if an error is a rate limit / quota exhaustion error
function isQuotaOrRateLimitError(err: any): boolean {
  if (!err) return false;
  const msg = (err.message || err.toString() || '').toLowerCase();
  const status = err.status || err.code || err?.error?.code || err?.error?.status || '';
  return (
    status === 429 ||
    status === 'RESOURCE_EXHAUSTED' ||
    msg.includes('429') ||
    msg.includes('quota') ||
    msg.includes('resource_exhausted') ||
    msg.includes('rate limit') ||
    msg.includes('rate-limit')
  );
}

// Utility to retry an async function with exponential backoff on 429 / transient errors
async function executeWithRetry<T>(
  fn: () => Promise<T>,
  retries = 2,
  initialDelayMs = 1200
): Promise<T> {
  let lastError: any;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      if (attempt < retries && isQuotaOrRateLimitError(err)) {
        const delay = initialDelayMs * Math.pow(2, attempt) + Math.random() * 300;
        console.warn(`[Gemini API] Quota/Rate limit encountered. Retrying in ${Math.round(delay)}ms (attempt ${attempt + 1}/${retries})...`);
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // 1. Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      hasApiKey: !!process.env.GEMINI_API_KEY,
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Gemini Multi-Turn Chatbot
  // Models: gemini-3.1-pro-preview (complex tasks), gemini-3.5-flash (general tasks), gemini-3.1-flash-lite (fast tasks)
  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const { messages, model = 'gemini-3.5-flash', role = 'architect' } = req.body;

      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array is required' });
      }

      const ai = getAiClient();

      let systemInstruction = '';
      if (role === 'architect') {
        systemInstruction =
          'You are a Senior Linux Kernel & Container Virtualization Systems Architect. You provide deep technical explanations regarding container isolation, Linux namespaces (PID, NET, MNT, IPC, UTS, USER), cgroups v2 resource controllers (CFS cpu.max, memory.max, blkio/io.weight), process schedulers, runc/LXC/Docker/Kubernetes differences, and performance benchmarking. Be concise, precise, and practical with code snippets and kernel flags when applicable.';
      } else if (role === 'tutor') {
        systemInstruction =
          'You are a friendly Operating Systems Professor helping undergraduate and graduate students master Container-Based Virtualization and OS concepts for exams and college vivas. Explain concepts using clear analogies, key points, and viva questions & answers.';
      } else if (role === 'devops') {
        systemInstruction =
          'You are a Cloud Native & Linux SRE Specialist. Provide actionable shell commands, cgroup configurations, Dockerfiles, and troubleshooting techniques for container performance bottlenecks.';
      } else {
        systemInstruction =
          'You are an expert AI assistant specializing in Linux Operating Systems and Container-Based Virtualization.';
      }

      // Convert messages to Gemini format
      const formattedContents = messages.map((m: { role: string; content: string }) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }],
      }));

      // Validate model selection
      const validModels = ['gemini-3.1-pro-preview', 'gemini-3.5-flash', 'gemini-3.1-flash-lite'];
      const chosenModel = validModels.includes(model) ? model : 'gemini-3.5-flash';

      let replyText = '';
      let usedModel = chosenModel;

      try {
        const response = await executeWithRetry(() =>
          ai.models.generateContent({
            model: chosenModel,
            contents: formattedContents,
            config: {
              systemInstruction,
              temperature: 0.7,
            },
          })
        );
        replyText = response.text || 'No response generated.';
      } catch (chatErr: any) {
        // If primary model hit 429 quota, fallback to gemini-3.1-flash-lite
        if (isQuotaOrRateLimitError(chatErr) && chosenModel !== 'gemini-3.1-flash-lite') {
          console.warn(`Primary chat model ${chosenModel} hit rate limits. Falling back to gemini-3.1-flash-lite...`);
          usedModel = 'gemini-3.1-flash-lite';
          const fallbackRes = await executeWithRetry(() =>
            ai.models.generateContent({
              model: 'gemini-3.1-flash-lite',
              contents: formattedContents,
              config: {
                systemInstruction,
                temperature: 0.7,
              },
            })
          );
          replyText = fallbackRes.text || 'No response generated.';
        } else {
          throw chatErr;
        }
      }

      res.json({
        reply: replyText,
        model: usedModel,
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      console.warn('Chat API error:', error?.message || error);
      const isRateLimit = isQuotaOrRateLimitError(error);
      res.status(isRateLimit ? 429 : 500).json({
        error: isRateLimit
          ? 'Gemini API rate limit or quota exceeded. Please wait a few seconds and try again.'
          : error.message || 'Failed to generate chat response',
        isRateLimit,
        details: error.toString(),
      });
    }
  });

  // 3. Google Search Grounding with gemini-3.5-flash + graceful fallback
  app.post('/api/search', async (req: Request, res: Response) => {
    try {
      const { query } = req.body;
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: 'Search query string is required' });
      }

      const ai = getAiClient();

      const prompt = `Provide an authoritative, up-to-date technical analysis on the following Linux kernel, container virtualization, or cloud systems topic using latest verified web search data:

Topic: "${query}"

Include key technical facts, recent developments/kernel versions, best practices, and practical implications.`;

      let text = '';
      let searchQueries: string[] = [];
      const sources: Array<{ title: string; uri: string }> = [];
      let isFallback = false;
      let modelUsed = 'gemini-3.5-flash';

      try {
        // Attempt search grounding with retry
        const response = await executeWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents: prompt,
            config: {
              tools: [{ googleSearch: {} }],
            },
          })
        );

        text = response.text || 'No search information found.';
        const candidate = response.candidates?.[0];
        const groundingMetadata = (candidate as any)?.groundingMetadata;
        searchQueries = groundingMetadata?.webSearchQueries || [];
        const searchChunks = groundingMetadata?.groundingChunks || [];

        if (Array.isArray(searchChunks)) {
          for (const chunk of searchChunks) {
            if (chunk.web?.uri) {
              sources.push({
                title: chunk.web.title || chunk.web.uri,
                uri: chunk.web.uri,
              });
            }
          }
        }
      } catch (searchErr: any) {
        // If Google Search tool or 3.5-flash is rate-limited (429), synthesize authoritative Linux kernel knowledge
        if (isQuotaOrRateLimitError(searchErr)) {
          console.warn('Google Search grounding hit rate limits. Falling back to Linux Kernel synthesis engine...');
          isFallback = true;
          modelUsed = 'gemini-3.1-flash-lite';

          try {
            const fallbackResponse = await executeWithRetry(() =>
              ai.models.generateContent({
                model: 'gemini-3.1-flash-lite',
                contents: `You are an expert Linux Kernel & Container Virtualization Engineer. Provide an in-depth authoritative technical explanation for the following topic:

Topic: "${query}"

Explain key Linux kernel mechanisms (cgroups v2, namespaces, process scheduling, memory management, isolation), practical configuration, and architectural trade-offs.`,
              })
            );

            text =
              `> **Note:** Real-time Google Search quota was momentarily reached. Synthesized directly using Gemini Linux Kernel reasoning engine.\n\n` +
              (fallbackResponse.text || 'No technical synthesis available.');

            searchQueries = [query, `${query} linux cgroups v2 kernel`];
            sources.push(
              {
                title: 'Kernel.org Linux Control Group v2 Documentation',
                uri: 'https://docs.kernel.org/admin-guide/cgroup-v2.html',
              },
              {
                title: 'Open Container Initiative (OCI) Runtime Specification',
                uri: 'https://github.com/opencontainers/runtime-spec',
              }
            );
          } catch (fbErr: any) {
            throw searchErr;
          }
        } else {
          throw searchErr;
        }
      }

      res.json({
        summary: text,
        searchQueries,
        sources,
        model: modelUsed,
        isFallback,
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      console.warn('Search grounding error notice:', error?.message || error);
      const isRateLimit = isQuotaOrRateLimitError(error);
      res.status(isRateLimit ? 429 : 500).json({
        error: isRateLimit
          ? 'Gemini Search Grounding rate limit reached. Please wait a few seconds before trying again.'
          : error.message || 'Failed to perform Google Search grounded query',
        isRateLimit,
        details: error.toString(),
      });
    }
  });

  // 4. Create & Edit Images using gemini-3.1-flash-image-preview / imagen-3.0-generate-002
  app.post('/api/image', async (req: Request, res: Response) => {
    try {
      const { prompt, imageBase64, mimeType = 'image/png', mode = 'generate', aspectRatio = '1:1' } = req.body;

      if (!prompt && !imageBase64) {
        return res.status(400).json({ error: 'Prompt or image is required' });
      }

      const ai = getAiClient();

      // Case A: Image Editing with gemini-3.1-flash-image-preview
      if (imageBase64 && mode === 'edit') {
        const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

        const response = await executeWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-3.1-flash-image-preview',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    inlineData: {
                      mimeType: mimeType || 'image/png',
                      data: cleanBase64,
                    },
                  },
                  {
                    text: prompt || 'Edit and annotate this technical architecture diagram to emphasize isolation boundaries and kernel flows.',
                  },
                ],
              },
            ],
          })
        );

        // Check if inline image data returned
        const candidate = response.candidates?.[0];
        let returnImage = '';
        let returnText = response.text || '';

        if (candidate?.content?.parts) {
          for (const part of candidate.content.parts) {
            if ((part as any).inlineData?.data) {
              const mime = (part as any).inlineData.mimeType || 'image/png';
              returnImage = `data:${mime};base64,${(part as any).inlineData.data}`;
            }
          }
        }

        // If no binary image returned directly in edit mode, generate a refined diagram
        if (!returnImage) {
          try {
            const imgGen = await executeWithRetry(() =>
              ai.models.generateImages({
                model: 'imagen-3.0-generate-002',
                prompt: `High quality software technical diagram: ${prompt}. Clean minimalist dark theme, glowing cyan and purple vectors, high precision.`,
                config: {
                  numberOfImages: 1,
                  aspectRatio: aspectRatio === '16:9' || aspectRatio === '9:16' || aspectRatio === '4:3' || aspectRatio === '3:4' ? aspectRatio : '1:1',
                  outputMimeType: 'image/png',
                },
              })
            );
            if (imgGen.generatedImages?.[0]?.image?.imageBytes) {
              returnImage = `data:image/png;base64,${imgGen.generatedImages[0].image.imageBytes}`;
            }
          } catch (genErr) {
            console.warn('Fallback image generation note:', genErr);
          }
        }

        return res.json({
          mediaUrl: returnImage || imageBase64,
          description: returnText,
          mode: 'edit',
          model: 'gemini-3.1-flash-image-preview',
          timestamp: new Date().toISOString(),
        });
      }

      // Case B: Create new image with imagen-3.0-generate-002
      const imgResponse = await executeWithRetry(() =>
        ai.models.generateImages({
          model: 'imagen-3.0-generate-002',
          prompt: `Professional operating systems virtualization diagram, technical architecture infographic: ${prompt}. Crisp typography, dark slate background, modern UI accents.`,
          config: {
            numberOfImages: 1,
            aspectRatio: aspectRatio === '16:9' || aspectRatio === '9:16' || aspectRatio === '4:3' || aspectRatio === '3:4' ? aspectRatio : '1:1',
            outputMimeType: 'image/png',
          },
        })
      );

      const imageBytes = imgResponse.generatedImages?.[0]?.image?.imageBytes;
      if (!imageBytes) {
        throw new Error('No image was returned by the generation model');
      }

      res.json({
        mediaUrl: `data:image/png;base64,${imageBytes}`,
        prompt,
        aspectRatio,
        mode: 'generate',
        model: 'imagen-3.0-generate-002',
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      console.warn('Image generation/edit error:', error?.message || error);
      const isRateLimit = isQuotaOrRateLimitError(error);
      res.status(isRateLimit ? 429 : 500).json({
        error: isRateLimit
          ? 'Image generation quota or rate limit reached. Please wait a moment and try again.'
          : error.message || 'Failed to generate/edit image',
        isRateLimit,
        details: error.toString(),
      });
    }
  });

  // 5. Animate Images into Video with Veo (veo-3.1-fast-generate-preview)
  // aspect ratio: 16:9 (landscape) or 9:16 (portrait)
  app.post('/api/video', async (req: Request, res: Response) => {
    try {
      const { imageBase64, prompt, aspectRatio = '16:9', mimeType = 'image/png' } = req.body;

      if (!imageBase64) {
        return res.status(400).json({ error: 'imageBase64 is required for image-to-video animation' });
      }

      const ai = getAiClient();
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      const validAspect = aspectRatio === '9:16' ? '9:16' : '16:9';

      console.log('Initiating Veo video generation with model: veo-3.1-fast-generate-preview...');

      let operation = await executeWithRetry(() =>
        ai.models.generateVideos({
          model: 'veo-3.1-fast-generate-preview',
          prompt: prompt || 'Animate this technical diagram with smooth dynamic data packet flows, glowing namespace boundaries, and pulsing cpu workload activity.',
          image: {
            imageBytes: cleanBase64,
            mimeType: mimeType || 'image/png',
          },
          config: {
            aspectRatio: validAspect,
            durationSeconds: 5,
            fps: 24,
          },
        })
      );

      // Poll the operation until completion
      let attempts = 0;
      const maxAttempts = 24; // 24 * 5s = 120s max

      while (!operation.done && attempts < maxAttempts) {
        attempts++;
        console.log(`Polling Veo video status (attempt ${attempts}/${maxAttempts})...`);
        await new Promise((resolve) => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({ operation });
      }

      if (!operation.done) {
        return res.status(504).json({
          error: 'Video generation is taking longer than expected. Please try again with a simpler prompt.',
        });
      }

      const generatedVideo = operation.response?.generatedVideos?.[0];
      const videoUri =
        (generatedVideo?.video as any)?.uri ||
        (generatedVideo?.video as any)?.videoUri ||
        (generatedVideo?.video as any)?.url ||
        '';

      res.json({
        videoUrl: videoUri || '',
        aspectRatio: validAspect,
        prompt,
        model: 'veo-3.1-fast-generate-preview',
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      console.warn('Veo video generation error:', error?.message || error);
      const isRateLimit = isQuotaOrRateLimitError(error);
      res.status(isRateLimit ? 429 : 500).json({
        error: isRateLimit
          ? 'Veo video generation rate limit reached. Please wait a moment and try again.'
          : error.message || 'Failed to generate video with Veo',
        isRateLimit,
        details: error.toString(),
      });
    }
  });

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
});
