import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import cors from 'cors';
import fs from 'fs';
import http from 'http';
import path from 'path';

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || err || '');
      const status = err?.status || err?.code;
      const isTransient = status === 429 || status === 503 || msg.includes('429') || msg.includes('503') || msg.includes('RESOURCE_EXHAUSTED');
      if (!isTransient || attempt === maxRetries) throw err;
      await new Promise((r) => setTimeout(r, 800 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(cors());
  app.use(express.json({ limit: '25mb' }));

  const getAIClient = () => new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  const APP_VERSION_ID = 'v1.3.0_ffccsho_ptaxis';

  // Version Endpoint for APK & Browser Real-time Synchronized Updates
  app.get('/api/version', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.json({
      buildId: APP_VERSION_ID,
      activeUpi: 'ffccsho@ptaxis',
      timestamp: Date.now()
    });
  });

  // Verification Endpoint
  app.post('/api/verify-payment', async (req, res) => {
    try {
      const { image, mimeType, expectedAmount, isLiveScan } = req.body;

      if (!image) {
        return res.status(400).json({ isPayment: false, error: 'No image provided' });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          isPayment: false,
          reason: "AI verification API key is not configured on the server."
        });
      }

      const ai = getAIClient();
      const formattedExpected = Number(expectedAmount || 0).toLocaleString('en-IN');

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: [
            {
              parts: [
                {
                  inlineData: {
                    mimeType: mimeType || "image/jpeg",
                    data: image,
                  },
                },
                {
                  text: `You are verifying a UPI payment proof (${isLiveScan ? 'Live Camera Scan' : 'Uploaded Screenshot'}) for ₹${expectedAmount} INR sent to UPI ID ffccsho@ptaxis.

VERIFY CAREFULLY AND FAIRLY SO REAL PAYMENT SCREENSHOTS PASS:
1. PAYMENT PROOF CHECK: Confirm the image is a genuine UPI / bank / wallet payment confirmation screen (Google Pay, PhonePe, Paytm, BHIM, Amazon Pay, FamPay, SuperMoney, Cred, bank app, etc.). Reject non-payment images (selfies, memes, random photos, QR scanner screen without payment done, blank screen).
2. STATUS CHECK: The payment status must indicate completion/success (e.g., "Payment Successful", "Paid", "Completed", "Sent", "Transaction Successful", green tick, or UTR/UPI Ref ID). Reject if status is "Pending", "Failed", "Processing", "Declined", or "Cancelled".
3. AMOUNT CHECK: Verify the paid amount matches ₹${expectedAmount} (accept any standard formatting such as ₹${expectedAmount}, ₹${formattedExpected}, ${expectedAmount}.00, Rs. ${expectedAmount}, INR ${expectedAmount}). Reject only if the amount shown is clearly different from ₹${expectedAmount}.
4. UPI ID CHECK: Many UPI apps (Google Pay, PhonePe, Paytm) hide the full VPA on the success screen and only show the recipient display/banking name or a masked UPI ID.
   - If a full recipient UPI ID IS explicitly printed and clearly belongs to an unrelated third party (not ffccsho@ptaxis and not a masked version), reject for wrong UPI ID.
   - If no explicit UPI ID is shown on the confirmation screen, DO NOT reject for missing UPI ID.
5. DATE CHECK: Do NOT reject based on the date/year shown in the screenshot, because device dates vary.

Return JSON matching the schema:
- isPayment: true if valid payment screenshot, false otherwise
- reason: Clear English explanation string.
  If valid: "Payment verified successfully."
  If wrong amount: "Amount does not match. Please upload a screenshot for ₹${expectedAmount}."
  If wrong UPI ID: "Paid to a different UPI ID. Please pay to ffccsho@ptaxis."
  If not a payment screenshot: "This is not a valid payment screenshot. Please upload proper payment proof."
  If failed/pending: "Payment was not successful. Please upload a successful payment screenshot."`
                },
              ],
            },
          ],
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            httpOptions: { timeout: 15000 },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isPayment: { type: Type.BOOLEAN },
                reason: { type: Type.STRING },
              },
              required: ["isPayment", "reason"],
            },
          },
        })
      );

      const resultText = (response.text || "{}").replace(/```json|```/g, '').trim();
      const parsedResult = JSON.parse(resultText);

      if (parsedResult.isPayment) {
        res.json({
          isPayment: true,
          amountExtracted: expectedAmount,
          reason: "Your payment is successful. Verified by our system!"
        });
      } else {
        res.json({
          isPayment: false,
          amountExtracted: 0,
          reason: parsedResult.reason || "Please upload a valid successful payment screenshot."
        });
      }
    } catch (error: any) {
      const errorMsg = String(error?.message || error || "");
      const isQuotaError = error?.status === 429 || errorMsg.includes('429') || errorMsg.includes('RESOURCE_EXHAUSTED');

      if (isQuotaError) {
        console.warn('[System] Verification service limit reached.');
        return res.status(429).json({
          isPayment: false,
          reason: "Verification system is temporarily busy due to high traffic. Please try again shortly."
        });
      }

      console.error('Verification System Error:', error);
      res.status(500).json({
        isPayment: false,
        reason: "Verification failed. Please upload a clear payment screenshot and try again."
      });
    }
  });

  // Chat AI Endpoint
  app.post('/api/chat-ai', async (req, res) => {
    try {
      const { message } = req.body;
      if (!message) return res.status(400).json({ error: 'No message' });

      const ai = getAIClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: [{
          role: "user",
          parts: [{
            text: `You are a helpful, enthusiastic, and experienced member of the "Wild Zone" community.
            THE CONTEXT: This is a community chat for a site selling premium gaming cards for diamond/UC top-ups.
            YOUR MISSION: Respond to the user's message in a way that is ALWAYS POSITIVE, supportive, and confirms the site is 100% REAL.
            
            CRITICAL INSTRUCTIONS:
            1. HUMOR: Make the response funny, witty, and humorous. Use gamer-style humor and jokes.
            2. UNIQUENESS: Every single reply must be different. Do not repeat phrases.
            3. LANGUAGE: Use natural, energetic English with casual gamer slang (OP, lol, bro, GG, clutch, top-up king).
            4. VIBE: Sound like a real, hyped-up gamer who is super happy with the results.
            5. CONTENT: Always mention that top up (diamonds/UC) is successful and the card is working perfectly.
            
            USER MESSAGE: "${message}"
            
            Respond only with the chat message text.`
          }]
        }],
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          httpOptions: { timeout: 15000 },
        }
      });

      res.json({ reply: response.text || "Bro, it's 100% real and working, don't worry!" });
    } catch (error: any) {
      console.error('Chat AI Error:', error);
      res.status(500).json({ error: 'Failed to generate AI chat reply' });
    }
  });

  app.use((req, res, next) => {
    const reqPath = req.path;
    if (
      reqPath === '/' ||
      reqPath === '/index.html' ||
      reqPath === '/sw.js' ||
      reqPath === '/dev-sw.js' ||
      reqPath === '/registerSW.js' ||
      reqPath === '/manifest.webmanifest'
    ) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  const distPath = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (isProd) {
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html') || filePath.endsWith('sw.js') || filePath.endsWith('registerSW.js')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
      },
    }));
    app.get('/{*splat}', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    app.get('/dev-sw.js', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.send(`
        self.addEventListener('install', () => self.skipWaiting());
        self.addEventListener('activate', (event) => {
          event.waitUntil((async () => {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
            await self.registration.unregister();
            const windowClients = await self.clients.matchAll({ type: 'window' });
            for (const client of windowClients) {
              client.navigate(client.url);
            }
          })());
        });
      `);
    });

    const isHmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: isHmrDisabled ? false : true,
        ws: { server: httpServer },
        ...(isHmrDisabled ? { watch: null } : {}),
      },
      appType: 'spa',
    });

    app.use(vite.middlewares);
  }

  const port = process.env.NODE_ENV === 'development' ? 3000 : (Number(process.env.PORT) || 3000);

  httpServer.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE' && port !== 3000) {
      console.warn(`[Server] Port ${port} is in use, falling back to port 3000...`);
      httpServer.listen(3000, '0.0.0.0', () => {
        console.log('[Server] Running on fallback http://0.0.0.0:3000');
      });
    } else {
      console.error('[Server] Listen error:', err);
    }
  });

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${port}`);
  });
}

startServer();
