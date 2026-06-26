export interface AIAnalysis {
  sentiment: 'positive' | 'negative' | 'neutral';
  impactScore: number; // 1-10
  keyTakeaways: string[];
  seoKeywords: string[];
  backgroundContext: string;
}

export interface Article {
  id: string;
  title: string;
  content: string;
  summary: string;
  url: string;
  sourceId: string;
  sourceName: string;
  authorId: string;
  authorName: string;
  categoryId: string;
  categoryName: string;
  publishedAt: string; // ISO String
  coverImage: string;
  isTrending: boolean;
  isBreaking: boolean;
  viewsCount: number;
  tags: string[];
  aiAnalysis: AIAnalysis | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Author {
  id: string;
  name: string;
  avatar: string;
  bio: string;
}

export interface Source {
  id: string;
  name: string;
  logo: string;
  website: string;
  feedUrl: string;
}

export interface Comment {
  id: string;
  articleId: string;
  userName: string;
  content: string;
  createdAt: string; // ISO String
  likes: number;
}

export interface Bookmark {
  id: string;
  articleId: string;
  userId: string;
  createdAt: string;
}

export interface Subscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface IngestionLog {
  timestamp: string;
  feedId: string;
  feedName: string;
  status: 'success' | 'failed';
  articlesFetched: number;
  articlesAdded: number;
  error?: string;
}

export interface NewsPlatformStats {
  totalArticles: number;
  totalViews: number;
  totalComments: number;
  totalSubscribers: number;
  categoryCounts: Record<string, number>;
  sourceCounts: Record<string, number>;
}
