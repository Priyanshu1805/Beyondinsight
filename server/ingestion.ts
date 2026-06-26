import Parser from 'rss-parser';
import { GoogleGenAI, Type } from '@google/genai';
import { db } from './db';
import { Article, IngestionLog } from '../src/types';

const parser = new Parser({
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/rss+xml, application/rdf+xml, application/atom+xml, application/xml, text/xml'
  },
  customFields: {
    item: [
      ['media:content', 'mediaContent'],
      ['enclosure', 'enclosure'],
      ['description', 'description']
    ]
  }
});

// Circuit breaker for Gemini API 429 Quotas
let isGeminiRateLimited = false;
let geminiRateLimitResetTime = 0;

// Define RSS feeds
export interface FeedConfig {
  id: string;
  name: string;
  url: string;
  defaultCategory: string;
}

export const RSS_FEEDS: FeedConfig[] = [
  // --- INDIAN CHANNELS (12) ---
  { id: 'scroll-india', name: 'Scroll.in India', url: 'https://news.google.com/rss/search?q=site:scroll.in+India&hl=en-IN', defaultCategory: 'India' },
  { id: 'timesofindia-india', name: 'Times of India', url: 'https://news.google.com/rss/search?q=site:timesofindia.indiatimes.com+India&hl=en-IN', defaultCategory: 'India' },
  { id: 'ndtv-india', name: 'NDTV India', url: 'https://news.google.com/rss/search?q=site:ndtv.com+India&hl=en-IN', defaultCategory: 'India' },
  { id: 'thehindu-india', name: 'The Hindu', url: 'https://news.google.com/rss/search?q=site:thehindu.com+National&hl=en-IN', defaultCategory: 'India' },
  { id: 'indianexpress-india', name: 'Indian Express', url: 'https://news.google.com/rss/search?q=site:indianexpress.com+India&hl=en-IN', defaultCategory: 'India' },
  { id: 'hindustantimes-india', name: 'Hindustan Times', url: 'https://news.google.com/rss/search?q=site:hindustantimes.com+India&hl=en-IN', defaultCategory: 'India' },
  { id: 'livemint-business', name: 'Livemint', url: 'https://news.google.com/rss/search?q=site:livemint.com+Business&hl=en-IN', defaultCategory: 'Business' },
  { id: 'economictimes-business', name: 'Economic Times', url: 'https://news.google.com/rss/search?q=site:economictimes.indiatimes.com+Economy&hl=en-IN', defaultCategory: 'Business' },
  { id: 'businessstandard-business', name: 'Business Standard', url: 'https://news.google.com/rss/search?q=site:business-standard.com+Business&hl=en-IN', defaultCategory: 'Business' },
  { id: 'indiatoday-india', name: 'India Today', url: 'https://news.google.com/rss/search?q=site:indiatoday.in+India&hl=en-IN', defaultCategory: 'India' },
  { id: 'firstpost-india', name: 'Firstpost', url: 'https://news.google.com/rss/search?q=site:firstpost.com+India&hl=en-IN', defaultCategory: 'India' },
  { id: 'cricbuzz-sports', name: 'Cricbuzz', url: 'https://news.google.com/rss/search?q=site:cricbuzz.com+Cricket&hl=en-IN', defaultCategory: 'Sports' },

  // --- GLOBAL CHANNELS (10) ---
  { id: 'bbc-world', name: 'BBC World News', url: 'https://news.google.com/rss/search?q=site:bbc.com+World&hl=en-US', defaultCategory: 'World' },
  { id: 'reuters-world', name: 'Reuters World', url: 'https://news.google.com/rss/search?q=site:reuters.com+World&hl=en-US', defaultCategory: 'World' },
  { id: 'ap-world', name: 'Associated Press', url: 'https://news.google.com/rss/search?q=site:apnews.com+World&hl=en-US', defaultCategory: 'World' },
  { id: 'nytimes-world', name: 'New York Times', url: 'https://news.google.com/rss/search?q=site:nytimes.com+World&hl=en-US', defaultCategory: 'World' },
  { id: 'theguardian-world', name: 'The Guardian', url: 'https://news.google.com/rss/search?q=site:theguardian.com+World&hl=en-US', defaultCategory: 'World' },
  { id: 'cnn-world', name: 'CNN', url: 'https://news.google.com/rss/search?q=site:edition.cnn.com+World&hl=en-US', defaultCategory: 'World' },
  { id: 'aljazeera-world', name: 'Al Jazeera', url: 'https://news.google.com/rss/search?q=site:aljazeera.com+World&hl=en-US', defaultCategory: 'World' },
  { id: 'politico-politics', name: 'Politico', url: 'https://news.google.com/rss/search?q=site:politico.com+Politics&hl=en-US', defaultCategory: 'Politics' },
  { id: 'bloomberg-world', name: 'Bloomberg', url: 'https://news.google.com/rss/search?q=site:bloomberg.com+Global&hl=en-US', defaultCategory: 'Business' },
  { id: 'ft-business', name: 'Financial Times', url: 'https://news.google.com/rss/search?q=site:ft.com+Global&hl=en-US', defaultCategory: 'Business' },

  // --- TECH & AI CHANNELS (10) ---
  { id: 'techcrunch-tech', name: 'TechCrunch', url: 'https://news.google.com/rss/search?q=site:techcrunch.com+Startups&hl=en-US', defaultCategory: 'Technology' },
  { id: 'theverge-tech', name: 'The Verge', url: 'https://news.google.com/rss/search?q=site:theverge.com+Tech&hl=en-US', defaultCategory: 'Technology' },
  { id: 'wired-tech', name: 'Wired', url: 'https://news.google.com/rss/search?q=site:wired.com+Technology&hl=en-US', defaultCategory: 'Technology' },
  { id: 'engadget-tech', name: 'Engadget', url: 'https://news.google.com/rss/search?q=site:engadget.com+Tech&hl=en-US', defaultCategory: 'Technology' },
  { id: 'techradar-tech', name: 'TechRadar', url: 'https://news.google.com/rss/search?q=site:techradar.com+Gadgets&hl=en-US', defaultCategory: 'Technology' },
  { id: 'mashable-tech', name: 'Mashable', url: 'https://news.google.com/rss/search?q=site:mashable.com+Tech&hl=en-US', defaultCategory: 'Technology' },
  { id: 'cnet-tech', name: 'CNET', url: 'https://news.google.com/rss/search?q=site:cnet.com+Reviews&hl=en-US', defaultCategory: 'Technology' },
  { id: 'arstechnica-tech', name: 'Ars Technica', url: 'https://news.google.com/rss/search?q=site:arstechnica.com+Tech&hl=en-US', defaultCategory: 'Technology' },
  { id: 'mitreview-ai', name: 'MIT Technology Review', url: 'https://news.google.com/rss/search?q=site:technologyreview.com+AI&hl=en-US', defaultCategory: 'AI' },
  { id: 'venturebeat-ai', name: 'VentureBeat AI', url: 'https://news.google.com/rss/search?q=site:venturebeat.com+AI&hl=en-US', defaultCategory: 'AI' },

  // --- SPORTS & CULTURE & ENTERTAINMENT (10) ---
  { id: 'espn-sports', name: 'ESPN', url: 'https://news.google.com/rss/search?q=site:espn.com+Sports&hl=en-US', defaultCategory: 'Sports' },
  { id: 'skysports-sports', name: 'Sky Sports', url: 'https://news.google.com/rss/search?q=site:skysports.com+Sports&hl=en-US', defaultCategory: 'Sports' },
  { id: 'si-sports', name: 'Sports Illustrated', url: 'https://news.google.com/rss/search?q=site:si.com+Sports&hl=en-US', defaultCategory: 'Sports' },
  { id: 'fifa-sports', name: 'FIFA News', url: 'https://news.google.com/rss/search?q=site:fifa.com+Football&hl=en-US', defaultCategory: 'Sports' },
  { id: 'variety-entertainment', name: 'Variety', url: 'https://news.google.com/rss/search?q=site:variety.com+Movies&hl=en-US', defaultCategory: 'Film & TV' },
  { id: 'hollywoodreporter-entertainment', name: 'Hollywood Reporter', url: 'https://news.google.com/rss/search?q=site:hollywoodreporter.com+Film&hl=en-US', defaultCategory: 'Film & TV' },
  { id: 'ew-entertainment', name: 'Entertainment Weekly', url: 'https://news.google.com/rss/search?q=site:ew.com+TV&hl=en-US', defaultCategory: 'Film & TV' },
  { id: 'rollingstone-culture', name: 'Rolling Stone', url: 'https://news.google.com/rss/search?q=site:rollingstone.com+Music&hl=en-US', defaultCategory: 'Culture' },
  { id: 'billboard-culture', name: 'Billboard', url: 'https://news.google.com/rss/search?q=site:billboard.com+Music&hl=en-US', defaultCategory: 'Culture' },
  { id: 'pitchfork-culture', name: 'Pitchfork', url: 'https://news.google.com/rss/search?q=site:pitchfork.com+Albums&hl=en-US', defaultCategory: 'Culture' },

  // --- ENVIRONMENT & HEALTH & SCIENCE (10) ---
  { id: 'grist-environment', name: 'Grist', url: 'https://news.google.com/rss/search?q=site:grist.org+Climate&hl=en-US', defaultCategory: 'Environment' },
  { id: 'insideclimate-environment', name: 'Inside Climate News', url: 'https://news.google.com/rss/search?q=site:insideclimatenews.org+Climate&hl=en-US', defaultCategory: 'Environment' },
  { id: 'climatehome-environment', name: 'Climate Home News', url: 'https://news.google.com/rss/search?q=site:climatechangenews.com+Climate&hl=en-US', defaultCategory: 'Environment' },
  { id: 'natgeo-environment', name: 'National Geographic', url: 'https://news.google.com/rss/search?q=site:nationalgeographic.com+Environment&hl=en-US', defaultCategory: 'Environment' },
  { id: 'healthline-health', name: 'Healthline', url: 'https://news.google.com/rss/search?q=site:healthline.com+Health&hl=en-US', defaultCategory: 'Health' },
  { id: 'medicalnewstoday-health', name: 'Medical News Today', url: 'https://news.google.com/rss/search?q=site:medicalnewstoday.com+Medical&hl=en-US', defaultCategory: 'Health' },
  { id: 'newscientist-health', name: 'New Scientist', url: 'https://news.google.com/rss/search?q=site:newscientist.com+Science&hl=en-US', defaultCategory: 'Health' },
  { id: 'nature-health', name: 'Nature Medicine', url: 'https://news.google.com/rss/search?q=site:nature.com+Medicine&hl=en-US', defaultCategory: 'Health' },
  { id: 'scientificamerican-health', name: 'Scientific American', url: 'https://news.google.com/rss/search?q=site:scientificamerican.com+Space&hl=en-US', defaultCategory: 'Health' },
  { id: 'nasa-health', name: 'NASA Space Science', url: 'https://news.google.com/rss/search?q=site:nasa.gov+Space&hl=en-US', defaultCategory: 'Health' }
];

// Helper to match category images based on category name
function getCategoryImage(categoryName: string): string {
  const images: Record<string, string> = {
    'Politics': 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=800&q=80',
    'India': 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&q=80',
    'World': 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&q=80',
    'Business': 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=800&q=80',
    'Technology': 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80',
    'AI': 'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=800&q=80',
    'Culture': 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&q=80',
    'Film & TV': 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&q=80',
    'Sports': 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&q=80',
    'Environment': 'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?w=800&q=80',
    'Health': 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800&q=80'
  };
  return images[categoryName] || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80';
}

// Fallback Rule-Based Categorization & Extraction (highly accurate backup)
function categorizeWithRules(title: string, content: string, defaultCategory: string) {
  const text = `${title} ${content}`.toLowerCase();
  
  let category = defaultCategory;
  let sentiment: 'positive' | 'negative' | 'neutral' = 'neutral';
  let impactScore = 5;
  const tags: string[] = [];

  // Match AI
  if (text.match(/\b(ai|artificial intelligence|openai|chatgpt|gpt-4|claude|gemini|deepmind|deep learning|neural|llm)\b/)) {
    category = 'AI';
    tags.push('Artificial Intelligence', 'Future Tech');
  } 
  // Match Technology (if not AI)
  else if (text.match(/\b(technology|tech|semiconductor|chip|processor|software|cyberattack|hacker|gadget|phone|operating system|computer|app|google|apple|microsoft)\b/)) {
    category = 'Technology';
    tags.push('Technology', 'Digital');
  } 
  // Match Politics
  else if (text.match(/\b(election|parliament|senate|congress|minister|president|biden|trump|modi|bjp|government|geopolitics|political|treaty|bill|legislation|legal|court)\b/)) {
    category = 'Politics';
    tags.push('Politics', 'Governance');
  } 
  // Match India (specific to regional topics if not already categorized, or adds tags)
  if (text.match(/\b(india|delhi|mumbai|bengaluru|bangalore|chennai|isro|rupee|hindustan|indian)\b/)) {
    if (category === 'World' || category === 'Business') {
      category = 'India';
    }
    tags.push('India');
  }
  // Match Sports
  if (text.match(/\b(sports|cricket|ipl|football|soccer|tennis|olympics|nba|wimbledon|champion|match|cup|goal|athlete|fifa)\b/)) {
    category = 'Sports';
    tags.push('Sports', 'Athletics');
  }
  // Match Environment
  if (text.match(/\b(climate|environment|carbon|global warming|ocean|forest|renewable|green energy|solar|pollution|conservation|co2)\b/)) {
    category = 'Environment';
    tags.push('Climate Change', 'Environment');
  }
  // Match Health
  if (text.match(/\b(health|medical|disease|vaccine|covid|virus|cancer|fda|hospital|nutrition|wellness|epidemic|mental health)\b/)) {
    category = 'Health';
    tags.push('Health', 'Medicine');
  }
  // Match Business
  if (text.match(/\b(business|market|stock|shares|nasdaq|finance|economy|interest rate|inflation|recession|acquisition|merger|revenue|billion|profit|sales|fed|bank)\b/)) {
    category = 'Business';
    tags.push('Economy', 'Business');
  }
  // Match Film & TV / Culture
  if (text.match(/\b(film|movie|oscar|hollywood|bollywood|netflix|actor|actress|director|theatre|music|art|exhibition|cultural|literature)\b/)) {
    if (text.match(/\b(film|movie|oscar|hollywood|netflix|actor)\b/)) {
      category = 'Film & TV';
      tags.push('Entertainment', 'Cinema');
    } else {
      category = 'Culture';
      tags.push('Art', 'Culture');
    }
  }

  // Sentiment rules
  if (text.match(/\b(success|breakthrough|launch|grows|profit|surge|advance|rescue|victory|won|optimistic|celebrates|restores|agreement)\b/)) {
    sentiment = 'positive';
    impactScore = 6;
  } else if (text.match(/\b(crash|killed|dead|charges|pleads|sentences|cyberattack|hacked|slump|recession|drop|decline|disaster|war|strike|crisis|accident|investigation|lawsuit|suspected|warning)\b/)) {
    sentiment = 'negative';
    impactScore = 7;
  }

  // Additional generic tags based on words
  if (text.includes('global') || text.includes('world') || text.includes('international')) {
    tags.push('Global');
  }

  const categoryObj = db.getCategories().find(c => c.name === category) || db.getCategories()[0];

  return {
    categoryName: category,
    categoryId: categoryObj.id,
    summary: title, // Rule-based uses title as summary
    tags: Array.from(new Set(tags)).slice(0, 4),
    sentiment,
    impactScore,
    keyTakeaways: [title, 'See link for full report.'],
    backgroundContext: 'This report is parsed from our real-time news aggregation network.'
  };
}

// Call Gemini API for advanced categorization and extraction
async function analyzeWithAI(title: string, content: string, defaultCategory: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    // No API key configured, use rule-based fallback
    console.log(`[Ingestion] Gemini API Key missing, falling back to rule-based analysis for: "${title.slice(0, 50)}..."`);
    return categorizeWithRules(title, content, defaultCategory);
  }

  // Check if circuit breaker / cooldown is active
  if (isGeminiRateLimited) {
    if (Date.now() < geminiRateLimitResetTime) {
      // Quietly fall back to rule-based
      return categorizeWithRules(title, content, defaultCategory);
    } else {
      isGeminiRateLimited = false;
    }
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const categoriesList = db.getCategories().map(c => c.name).join(', ');
    const systemPrompt = `You are an expert news editor and AI classification engine. Analyze the following news article (title and excerpt) and return a structured JSON response matching the requested schema.

Schema requirements:
- category: MUST be exactly one of these: [${categoriesList}]. Choose the single most appropriate.
- summary: A crisp, professional, human-grade 1-to-2 sentence summary of this news (maximum 200 characters). Do NOT repeat the title.
- sentiment: Choose exactly 'positive', 'negative', or 'neutral'.
- impactScore: An integer from 1 to 10 assessing the magnitude of this news' long-term impact on society, markets, or global relations (1=trivial, 10=globe-shifting).
- tags: A JSON array of 3 to 5 highly relevant industry tags or search keywords.
- keyTakeaways: A JSON array of exactly 3 crucial executive bullet points summarizing key details.
- backgroundContext: A single, insightful sentence providing historical or technical background context that helps a general reader understand the significance of this news.

You must reply with pure valid JSON only, no markdown formatting, no \`\`\`json wrappers.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Title: ${title}\nExcerpt: ${content}`,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            summary: { type: Type.STRING },
            sentiment: { type: Type.STRING },
            impactScore: { type: Type.INTEGER },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            keyTakeaways: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            backgroundContext: { type: Type.STRING }
          },
          required: ['category', 'summary', 'sentiment', 'impactScore', 'tags', 'keyTakeaways', 'backgroundContext']
        }
      }
    });

    const text = response.text?.trim() || '';
    const parsed = JSON.parse(text);

    // Validate category is correct
    let matchedCategory = db.getCategories().find(c => c.name.toLowerCase() === parsed.category?.toLowerCase());
    if (!matchedCategory) {
      matchedCategory = db.getCategories().find(c => c.name === defaultCategory) || db.getCategories()[0];
    }

    return {
      categoryName: matchedCategory.name,
      categoryId: matchedCategory.id,
      summary: parsed.summary || title,
      tags: parsed.tags || [matchedCategory.name],
      sentiment: (parsed.sentiment === 'positive' || parsed.sentiment === 'negative') ? parsed.sentiment : 'neutral' as 'positive' | 'negative' | 'neutral',
      impactScore: Math.max(1, Math.min(10, Number(parsed.impactScore) || 5)),
      keyTakeaways: Array.isArray(parsed.keyTakeaways) ? parsed.keyTakeaways.slice(0, 3) : [title],
      backgroundContext: parsed.backgroundContext || 'No additional historical context is currently available.'
    };
  } catch (err: any) {
    const errMsg = err?.message || String(err);
    if (
      errMsg.includes('429') ||
      errMsg.includes('Quota exceeded') ||
      errMsg.includes('RESOURCE_EXHAUSTED') ||
      err?.status === 429
    ) {
      isGeminiRateLimited = true;
      geminiRateLimitResetTime = Date.now() + 60000; // 60 seconds cooldown to let quota reset
      console.warn(`[Ingestion] Gemini API rate limit hit (429). Activating 60s cooldown and falling back to rule-based analysis for: "${title.slice(0, 50)}..."`);
    } else {
      console.error(`[Ingestion] Gemini API error for "${title.slice(0, 50)}...", falling back to rule-based:`, err);
    }
    return categorizeWithRules(title, content, defaultCategory);
  }
}

// Main function to fetch and process a single feed
export async function processFeed(feedConfig: FeedConfig): Promise<{ fetched: number; added: number; error?: string }> {
  console.log(`[Ingestion] Fetching feed: ${feedConfig.name} (${feedConfig.url})`);
  
  try {
    const feed = await parser.parseURL(feedConfig.url);
    const items = feed.items || [];
    
    let addedCount = 0;
    
    // We process the top 5 articles from each feed to stay fresh but avoid hitting rate limits or slow loops
    const articlesToProcess = items.slice(0, 5);

    for (const item of articlesToProcess) {
      const url = item.link || item.guid || '';
      if (!url) continue;

      // Check if already in DB
      const existing = db.getArticles({ search: url }).articles.find(a => a.url === url);
      if (existing) {
        continue; // Skip duplicates
      }

      const anyItem = item as any;
      const title = anyItem.title || 'Untitled Article';
      const content = anyItem.contentSnippet || anyItem.content || anyItem.description || '';
      const publishedAt = anyItem.isoDate || anyItem.pubDate || new Date().toISOString();
      const authorName = anyItem.creator || anyItem.author || feedConfig.name;

      // Analyze article (AI first, rules fallback)
      const analysis = await analyzeWithAI(title, content, feedConfig.defaultCategory);

      // Determine a nice cover image (either RSS image or Unsplash thematic)
      let coverImage = getCategoryImage(analysis.categoryName);
      if (anyItem.enclosure?.url) {
        coverImage = anyItem.enclosure.url;
      } else if (anyItem.mediaContent?.$.url) {
        coverImage = anyItem.mediaContent.$.url;
      }

      // Check if this article should be breaking (high impact and recent)
      const isBreaking = analysis.impactScore >= 8 && (Date.now() - new Date(publishedAt).getTime()) < 24 * 60 * 60 * 1000;

      // Insert article
      db.addArticle({
        title,
        content: content + '\n\nFull coverage available at the source website.',
        summary: analysis.summary,
        url,
        sourceId: feedConfig.id.split('-')[0], // e.g. reuters-world -> reuters
        sourceName: feedConfig.name.split(' ')[0], // e.g. Reuters World -> Reuters
        authorId: 'auth_2', // Default to Arjun
        authorName,
        categoryId: analysis.categoryId,
        categoryName: analysis.categoryName,
        publishedAt,
        coverImage,
        isBreaking,
        tags: analysis.tags,
        aiAnalysis: {
          sentiment: analysis.sentiment,
          impactScore: analysis.impactScore,
          keyTakeaways: analysis.keyTakeaways,
          seoKeywords: analysis.tags,
          backgroundContext: analysis.backgroundContext
        }
      });

      addedCount++;
    }

    // Log success
    db.addIngestionLog({
      feedId: feedConfig.id,
      feedName: feedConfig.name,
      status: 'success',
      articlesFetched: items.length,
      articlesAdded: addedCount
    });

    return { fetched: items.length, added: addedCount };
  } catch (error: any) {
    const errorMsg = error.message || String(error);
    console.error(`[Ingestion] Failed to process feed ${feedConfig.name}:`, errorMsg);
    
    db.addIngestionLog({
      feedId: feedConfig.id,
      feedName: feedConfig.name,
      status: 'failed',
      articlesFetched: 0,
      articlesAdded: 0,
      error: errorMsg
    });

    return { fetched: 0, added: 0, error: errorMsg };
  }
}

// Run ingestion across ALL configured feeds
export async function ingestAllFeeds(): Promise<{ successCount: number; totalFeeds: number; articlesAdded: number }> {
  console.log('[Ingestion] Starting full ingestion loop...');
  let successCount = 0;
  let articlesAdded = 0;

  for (const feed of RSS_FEEDS) {
    const result = await processFeed(feed);
    if (!result.error) {
      successCount++;
    }
    articlesAdded += result.added;
    
    // Tiny delay to avoid flooding feeds
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log(`[Ingestion] Finished ingestion loop. Feeds: ${successCount}/${RSS_FEEDS.length} succeeded. Added ${articlesAdded} new articles.`);
  return { successCount, totalFeeds: RSS_FEEDS.length, articlesAdded };
}

// Background Cron-like Scheduler (Every 5 minutes)
let schedulerInterval: NodeJS.Timeout | null = null;

export function startIngestionScheduler() {
  if (schedulerInterval) {
    console.log('[Ingestion] Scheduler is already running.');
    return;
  }

  console.log('[Ingestion] Initializing automated background ingestion scheduler...');
  
  // Run first ingestion immediately on server startup to grab some fresh real news!
  // We run this asynchronously so it does not block Express server booting
  setTimeout(() => {
    ingestAllFeeds().catch(err => console.error('[Ingestion] Initial ingestion failed:', err));
  }, 2000);

  // Set interval of 5 minutes (5 * 60 * 1000 ms)
  const FIVE_MINUTES = 5 * 60 * 1000;
  schedulerInterval = setInterval(() => {
    console.log('[Ingestion] Automated scheduler triggered feed fetch.');
    ingestAllFeeds().catch(err => console.error('[Ingestion] Scheduled ingestion failed:', err));
  }, FIVE_MINUTES);
}

export function stopIngestionScheduler() {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
    console.log('[Ingestion] Scheduler stopped.');
  }
}
