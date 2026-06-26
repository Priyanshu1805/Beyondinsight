import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db, readDb, writeDb } from './server/db';
import { ingestAllFeeds, startIngestionScheduler } from './server/ingestion';
import nodemailer from 'nodemailer';
import { GoogleGenAI, Type } from '@google/genai';

// Initialize server-side Gemini client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const rateLimitStore: Record<string, { count: number; resetAt: number }> = {};
function rateLimit(ip: string, key: string, limit: number, windowMs: number): boolean {
  const storeKey = `${ip}:${key}`;
  const now = Date.now();
  const entry = rateLimitStore[storeKey];
  if (!entry || now > entry.resetAt) {
    rateLimitStore[storeKey] = { count: 1, resetAt: now + windowMs };
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count++;
  return true;
}

function getMailer() {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  if (!user || !pass) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: { user, pass }
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Parse JSON bodies
  app.use(express.json());

  // Add latency/logging middleware for better diagnostics in logs
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      console.log(`[HTTP] ${req.method} ${req.url} ${res.statusCode} - ${Date.now() - start}ms`);
    });
    next();
  });

  // --- API ROUTE ENDPOINTS ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'healthy', database: 'ready', time: new Date().toISOString() });
  });

  // Helper to dynamically generate rich realistic news articles matching a user's search query
  async function generateSearchArticles(searchQuery: string) {
    if (!process.env.GEMINI_API_KEY) {
      console.warn('[Search Generator] GEMINI_API_KEY is not defined. Skipping dynamic generation.');
      return;
    }

    console.log(`[Search Generator] Low results for "${searchQuery}". Dynamically generating fresh articles...`);
    try {
      const categories = db.getCategories();
      const categoriesListStr = categories.map(c => `ID: "${c.id}", Name: "${c.name}"`).join('; ');

      const prompt = `You are the chief content editor for "Beyond Insight", a highly premium, credible digital newspaper.
The user has searched for: "${searchQuery}".
We currently do not have articles covering this topic.

Generate 3 diverse, highly realistic, professional journalistic news articles related to this topic ("${searchQuery}").
Each article must have rich narrative depth, professional vocabulary, and realistic background details.

Choose the most appropriate category ID and Name for each article from this list:
[${categoriesListStr}]

Structure your response as a JSON array of objects conforming EXACTLY to this schema:
[
  {
    "title": "A highly premium, realistic headline containing details about the search topic",
    "summary": "A concise, engaging 1-sentence description.",
    "content": "A detailed multi-paragraph (3-4 paragraphs) news story. Must feel like a real professional journalist wrote it, with quotes from authorities, specific figures, and contextual depth.",
    "url": "https://beyondinsight.com/story-slug-here",
    "sourceId": "reuters",
    "sourceName": "Reuters",
    "authorName": "Arjun Mehta",
    "categoryId": "category-id-from-list",
    "categoryName": "Category Name from list",
    "publishedAt": "ISO Date String (recent, e.g. within the last 2 days)",
    "coverImage": "An elegant high-quality Unsplash image URL matching the topic, e.g. https://images.unsplash.com/photo-...",
    "isBreaking": false,
    "tags": ["Tag1", "Tag2"],
    "aiAnalysis": {
      "sentiment": "positive | negative | neutral",
      "impactScore": 7,
      "keyTakeaways": ["Key insight 1", "Key insight 2"],
      "backgroundContext": "Brief context about the story's broader implications."
    }
  }
]`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                content: { type: Type.STRING },
                url: { type: Type.STRING },
                sourceId: { type: Type.STRING },
                sourceName: { type: Type.STRING },
                authorName: { type: Type.STRING },
                categoryId: { type: Type.STRING },
                categoryName: { type: Type.STRING },
                publishedAt: { type: Type.STRING },
                coverImage: { type: Type.STRING },
                isBreaking: { type: Type.BOOLEAN },
                tags: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                aiAnalysis: {
                  type: Type.OBJECT,
                  properties: {
                    sentiment: { type: Type.STRING },
                    impactScore: { type: Type.INTEGER },
                    keyTakeaways: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                    },
                    backgroundContext: { type: Type.STRING }
                  },
                  required: ['sentiment', 'impactScore', 'keyTakeaways', 'backgroundContext']
                }
              },
              required: [
                'title', 'summary', 'content', 'url', 'sourceId', 'sourceName', 
                'authorName', 'categoryId', 'categoryName', 'publishedAt', 
                'coverImage', 'isBreaking', 'tags', 'aiAnalysis'
              ]
            }
          }
        }
      });

      const text = response.text;
      if (text) {
        const generated = JSON.parse(text);
        if (Array.isArray(generated)) {
          for (const item of generated) {
            db.addArticle({
              title: item.title,
              content: item.content,
              summary: item.summary,
              url: item.url + `-${Math.floor(Math.random() * 1000)}`, // avoid exact duplicates
              sourceId: item.sourceId || 'reuters',
              sourceName: item.sourceName || 'Reuters',
              authorId: 'auth_1',
              authorName: item.authorName || 'Elena Rostova',
              categoryId: item.categoryId || 'cat_world',
              categoryName: item.categoryName || 'World',
              publishedAt: item.publishedAt || new Date().toISOString(),
              coverImage: item.coverImage || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80',
              isBreaking: item.isBreaking || false,
              tags: item.tags || ['Latest'],
              aiAnalysis: item.aiAnalysis || null
            });
          }
          console.log(`[Search Generator] Successfully integrated ${generated.length} fresh articles.`);
        }
      }
    } catch (error) {
      console.error('[Search Generator] Failed to generate fallback articles:', error);
    }
  }

  // Get articles list (filters: categorySlug, sourceId, search, isTrending, isBreaking, limit, offset)
  app.get('/api/articles', async (req, res) => {
    try {
      const categorySlug = req.query.categorySlug as string;
      const sourceId = req.query.sourceId as string;
      const search = req.query.search as string;
      const isTrending = req.query.isTrending === 'true' ? true : req.query.isTrending === 'false' ? false : undefined;
      const isBreaking = req.query.isBreaking === 'true' ? true : req.query.isBreaking === 'false' ? false : undefined;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;

      let result = db.getArticles({
        categorySlug,
        sourceId,
        search,
        isTrending,
        isBreaking,
        limit,
        offset
      });

      // Enhancer: If user is searching and we have less than 3 articles, dynamically generate using Gemini!
      if (search && search.trim().length > 1 && result.articles.length < 3) {
        await generateSearchArticles(search.trim());
        
        // Fetch again to include generated articles
        result = db.getArticles({
          categorySlug,
          sourceId,
          search,
          isTrending,
          isBreaking,
          limit,
          offset
        });
      }

      res.json(result);
    } catch (error: any) {
      console.error('API Error /api/articles:', error);
      res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
  });

  // Get single article by ID
  app.get('/api/articles/:id', (req, res) => {
    try {
      const articleId = req.params.id;
      const article = db.getArticleById(articleId);
      
      if (!article) {
        return res.status(404).json({ error: 'Article not found' });
      }

      // Increment views count on hit!
      const updatedArticle = db.incrementArticleViews(articleId);
      res.json(updatedArticle);
    } catch (error: any) {
      console.error('API Error /api/articles/:id:', error);
      res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
  });

  // Get categories
  app.get('/api/categories', (req, res) => {
    try {
      res.json(db.getCategories());
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get sources
  app.get('/api/sources', (req, res) => {
    try {
      res.json(db.getSources());
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get authors
  app.get('/api/authors', (req, res) => {
    try {
      res.json(db.getAuthors());
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get comments for an article
  app.get('/api/comments', (req, res) => {
    try {
      const articleId = req.query.articleId as string;
      if (!articleId) {
        return res.status(400).json({ error: 'Missing articleId query parameter' });
      }
      res.json(db.getComments(articleId));
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Auth Login Endpoint
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@beyondinsight.com';
    const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'change_me_in_env';
    if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      res.json({ success: true, email });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  });

  // Add comment to an article
  app.post('/api/comments', (req, res) => {
    try {
      const ip = req.ip || 'unknown';
      if (!rateLimit(ip, 'comments', 10, 60 * 1000)) {
        return res.status(429).json({ error: 'Too many comments. Please wait a moment.' });
      }

      const { articleId, userName, content } = req.body;
      if (!articleId || !userName || !content) {
        return res.status(400).json({ error: 'Missing required fields: articleId, userName, content' });
      }

      if (userName.length > 60) {
        return res.status(400).json({ error: 'Your name cannot exceed 60 characters.' });
      }
      if (content.length > 1000) {
        return res.status(400).json({ error: 'Your comment cannot exceed 1000 characters.' });
      }

      const newComment = db.addComment({ articleId, userName, content });
      res.status(201).json(newComment);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Like a comment
  app.post('/api/comments/:id/like', (req, res) => {
    try {
      const commentId = req.params.id;
      const updated = db.likeComment(commentId);
      if (!updated) {
        return res.status(404).json({ error: 'Comment not found' });
      }
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Add email subscriber (Newsletter)
  app.post('/api/subscribe', async (req, res) => {
    try {
      const ip = req.ip || 'unknown';
      if (!rateLimit(ip, 'subscribe', 3, 60 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many subscription attempts. Please try again later.' });
      }

      const { email } = req.body;
      if (!email || !email.includes('@')) {
        return res.status(400).json({ error: 'Invalid or missing email address' });
      }
      const sub = db.addSubscriber(email);

      // Welcome Email trigger
      const mailer = getMailer();
      if (mailer) {
        try {
          await mailer.sendMail({
            from: process.env.EMAIL_FROM || `Beyond Insight <${process.env.EMAIL_USER}>`,
            to: email,
            subject: 'Welcome to Beyond Insight Newsletter!',
            html: `<h2>You're subscribed!</h2><p>Thank you for joining Beyond Insight. You'll receive daily AI-curated news summaries every morning.</p><p><small><a href="${process.env.APP_URL || 'http://localhost:3000'}/api/unsubscribe?email=${email}">Unsubscribe</a></small></p>`
          });
        } catch (mailErr) {
          console.error('[Mail] Welcome email failed:', mailErr);
        }
      }

      res.status(201).json({ success: true, email: sub.email, message: 'Subscribed successfully!' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Toggle bookmark
  app.post('/api/bookmarks', (req, res) => {
    try {
      const { userId, articleId } = req.body;
      if (!userId || !articleId) {
        return res.status(400).json({ error: 'Missing userId or articleId' });
      }
      const result = db.toggleBookmark(userId, articleId);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get user bookmarks
  app.get('/api/bookmarks/:userId', (req, res) => {
    try {
      const userId = req.params.userId;
      res.json(db.getBookmarks(userId));
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Fetch stats (for analytics page/dashboard charts)
  app.get('/api/stats', (req, res) => {
    try {
      res.json(db.getStats());
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Manual Trigger: Fetch and process RSS feeds instantly!
  app.post('/api/ingestion/trigger', async (req, res) => {
    try {
      console.log('[API] Manual ingestion trigger requested');
      const start = Date.now();
      const results = await ingestAllFeeds();
      res.json({
        success: true,
        durationMs: Date.now() - start,
        ...results
      });
    } catch (error: any) {
      console.error('[API] Ingestion trigger failed:', error);
      res.status(500).json({ error: error.message || 'Failed to execute RSS feed ingestion' });
    }
  });

  // Fetch ingestion logs
  app.get('/api/ingestion/logs', (req, res) => {
    try {
      res.json(db.getIngestionLogs());
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ==========================================
  // ADMINISTRATOR API ROUTES
  // ==========================================

  // Simple admin auth — check X-Admin-Key header
  const ADMIN_KEY = process.env.ADMIN_KEY || 'beyondinsight_admin_2026';

  function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
    const key = req.headers['x-admin-key'];
    if (key !== ADMIN_KEY) {
      return res.status(403).json({ error: 'Forbidden: Invalid admin key' });
    }
    next();
  }

  // GET /api/admin/overview — dashboard stats
  app.get('/api/admin/overview', requireAdmin, (req, res) => {
    const stats = db.getStats();
    const allArticles = db.getArticles({ limit: 9999 });
    const logs = db.getIngestionLogs();
    const recentLogs = logs.slice(0, 5);
    const failedFeeds = logs.filter(l => l.status === 'failed').length;
    res.json({
      ...stats,
      totalArticles: allArticles.totalCount,
      recentIngestionLogs: recentLogs,
      failedFeedsLast24h: failedFeeds,
      lastIngestionAt: logs[0]?.timestamp || null
    });
  });

  // GET /api/admin/articles — paginated with full control
  app.get('/api/admin/articles', requireAdmin, (req, res) => {
    const limit = Number(req.query.limit) || 20;
    const offset = Number(req.query.offset) || 0;
    const search = req.query.search as string;
    const categorySlug = req.query.categorySlug as string;
    res.json(db.getArticles({ limit, offset, search, categorySlug }));
  });

  // PATCH /api/admin/articles/:id — update article fields
  app.patch('/api/admin/articles/:id', requireAdmin, (req, res) => {
    try {
      const { isBreaking, isTrending, categoryId, categoryName } = req.body;
      const data = readDb();
      const idx = data.articles.findIndex(a => a.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Article not found' });
      if (isBreaking !== undefined) data.articles[idx].isBreaking = isBreaking;
      if (isTrending !== undefined) data.articles[idx].isTrending = isTrending;
      if (categoryId) data.articles[idx].categoryId = categoryId;
      if (categoryName) data.articles[idx].categoryName = categoryName;
      writeDb(data);
      res.json(data.articles[idx]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/admin/articles/:id
  app.delete('/api/admin/articles/:id', requireAdmin, (req, res) => {
    try {
      const data = readDb();
      const before = data.articles.length;
      data.articles = data.articles.filter(a => a.id !== req.params.id);
      if (data.articles.length === before) return res.status(404).json({ error: 'Not found' });
      writeDb(data);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/admin/comments — all comments
  app.get('/api/admin/comments', requireAdmin, (req, res) => {
    try {
      const data = readDb();
      res.json(data.comments.slice().reverse()); // newest first
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/admin/comments/:id
  app.delete('/api/admin/comments/:id', requireAdmin, (req, res) => {
    try {
      const data = readDb();
      const before = data.comments.length;
      data.comments = data.comments.filter(c => c.id !== req.params.id);
      if (data.comments.length === before) return res.status(404).json({ error: 'Not found' });
      writeDb(data);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/admin/subscribers
  app.get('/api/admin/subscribers', requireAdmin, (req, res) => {
    try {
      const data = readDb();
      res.json(data.subscribers);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/admin/subscribers/:id
  app.delete('/api/admin/subscribers/:id', requireAdmin, (req, res) => {
    try {
      const data = readDb();
      data.subscribers = data.subscribers.filter(s => s.id !== req.params.id);
      writeDb(data);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/admin/broadcast — send newsletter to all subscribers (stub)
  app.post('/api/admin/broadcast', requireAdmin, async (req, res) => {
    try {
      const { subject, body } = req.body;
      if (!subject || !body) return res.status(400).json({ error: 'subject and body required' });
      const data = readDb();
      const count = data.subscribers.length;
      // TODO: integrate nodemailer here to actually send if set up
      console.log(`[Admin] Broadcast triggered: "${subject}" to ${count} subscribers`);
      res.json({ success: true, recipientCount: count, message: `Broadcast queued for ${count} subscribers` });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- VITE DEV / PRODUCTION BUILD ROUTING ---

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('[Vite] Development middleware mounted successfully');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('[Production] Serving static files from', distPath);
  }

  // Bind to 0.0.0.0 and port 3000 as required by the reverse proxy
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n======================================================`);
    console.log(`  GLOBAL NEWS PLATFORM IS RUNNING AT http://localhost:${PORT}`);
    console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`======================================================\n`);
  });

  // Launch the automated news collector cron scheduler
  startIngestionScheduler();
}

startServer().catch(err => {
  console.error('CRITICAL: Server crashed during bootstrap phase:', err);
});
