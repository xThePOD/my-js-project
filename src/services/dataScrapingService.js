import axios from 'axios';
import * as cheerio from 'cheerio';
import { logger } from '../utils/logger.js';

class DataScrapingService {
  constructor() {
    this.initialized = false;
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  async initialize() {
    try {
      logger.info('Initializing Data Scraping Service...');
      this.initialized = true;
      logger.info('Data Scraping Service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Data Scraping Service:', error);
      throw error;
    }
  }

  // Get trending hashtags from Twitter
  async getTrendingHashtags(limit = 10) {
    try {
      const cacheKey = 'trending_hashtags';
      const cached = this.getCachedData(cacheKey);
      if (cached) return cached;

      logger.info('Fetching trending hashtags...');
      
      // Using a public API for trending topics
      const response = await axios.get('https://api.trending-tweets.com/trending', {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      const hashtags = response.data.slice(0, limit).map(trend => ({
        hashtag: trend.hashtag || trend.name,
        volume: trend.volume || 0,
        category: trend.category || 'general'
      }));

      this.setCachedData(cacheKey, hashtags);
      return hashtags;
    } catch (error) {
      logger.warn('Failed to fetch trending hashtags, using fallback:', error.message);
      return this.getFallbackHashtags();
    }
  }

  // Get trending topics from Reddit
  async getTrendingTopics(limit = 10) {
    try {
      const cacheKey = 'trending_topics';
      const cached = this.getCachedData(cacheKey);
      if (cached) return cached;

      logger.info('Fetching trending topics from Reddit...');
      
      const response = await axios.get('https://www.reddit.com/r/popular.json', {
        timeout: 10000,
        headers: {
          'User-Agent': 'Social Media Automation Tool'
        }
      });

      const topics = response.data.data.children.slice(0, limit).map(post => ({
        title: post.data.title,
        subreddit: post.data.subreddit,
        score: post.data.score,
        url: `https://reddit.com${post.data.permalink}`,
        category: this.categorizeTopic(post.data.title)
      }));

      this.setCachedData(cacheKey, topics);
      return topics;
    } catch (error) {
      logger.warn('Failed to fetch trending topics, using fallback:', error.message);
      return this.getFallbackTopics();
    }
  }

  // Get current news headlines
  async getCurrentNews(limit = 10) {
    try {
      const cacheKey = 'current_news';
      const cached = this.getCachedData(cacheKey);
      if (cached) return cached;

      logger.info('Fetching current news...');
      
      // Using NewsAPI (you'll need to add your API key)
      const response = await axios.get('https://newsapi.org/v2/top-headlines', {
        params: {
          country: 'us',
          pageSize: limit,
          apiKey: process.env.NEWS_API_KEY || 'demo'
        },
        timeout: 10000
      });

      const news = response.data.articles.map(article => ({
        title: article.title,
        description: article.description,
        url: article.url,
        publishedAt: article.publishedAt,
        source: article.source.name,
        category: this.categorizeNews(article.title)
      }));

      this.setCachedData(cacheKey, news);
      return news;
    } catch (error) {
      logger.warn('Failed to fetch news, using fallback:', error.message);
      return this.getFallbackNews();
    }
  }

  // Get platform-specific insights
  async getPlatformInsights(platform) {
    try {
      const cacheKey = `platform_insights_${platform}`;
      const cached = this.getCachedData(cacheKey);
      if (cached) return cached;

      logger.info(`Fetching ${platform} platform insights...`);

      let insights = {};

      switch (platform.toLowerCase()) {
        case 'twitter':
          insights = await this.getTwitterInsights();
          break;
        case 'linkedin':
          insights = await this.getLinkedInInsights();
          break;
        case 'facebook':
          insights = await this.getFacebookInsights();
          break;
        default:
          insights = await this.getGeneralInsights();
      }

      this.setCachedData(cacheKey, insights);
      return insights;
    } catch (error) {
      logger.warn(`Failed to fetch ${platform} insights:`, error.message);
      return this.getFallbackInsights(platform);
    }
  }

  // Get Twitter-specific insights
  async getTwitterInsights() {
    return {
      bestPostingTimes: ['9:00 AM', '1:00 PM', '3:00 PM'],
      optimalLength: '280 characters',
      trendingHashtags: await this.getTrendingHashtags(5),
      engagementTips: [
        'Use 1-2 hashtags for maximum engagement',
        'Ask questions to encourage replies',
        'Include visuals when possible',
        'Post during peak hours (9 AM, 1 PM, 3 PM)'
      ],
      contentTypes: ['Thread', 'Quote Tweet', 'Poll', 'Image', 'Video']
    };
  }

  // Get LinkedIn-specific insights
  async getLinkedInInsights() {
    return {
      bestPostingTimes: ['8:00 AM', '12:00 PM', '5:00 PM'],
      optimalLength: '150-300 characters',
      trendingTopics: await this.getTrendingTopics(5),
      engagementTips: [
        'Share professional insights and experiences',
        'Use 3-5 hashtags for better reach',
        'Include a call-to-action',
        'Post during business hours'
      ],
      contentTypes: ['Article', 'Video', 'Document', 'Poll', 'Event']
    };
  }

  // Get Facebook-specific insights
  async getFacebookInsights() {
    return {
      bestPostingTimes: ['9:00 AM', '1:00 PM', '3:00 PM'],
      optimalLength: '40-80 characters',
      trendingTopics: await this.getTrendingTopics(5),
      engagementTips: [
        'Use emotional hooks in your posts',
        'Include relevant images or videos',
        'Ask engaging questions',
        'Post when your audience is most active'
      ],
      contentTypes: ['Status', 'Photo', 'Video', 'Event', 'Link']
    };
  }

  // Get general insights
  async getGeneralInsights() {
    return {
      trendingHashtags: await this.getTrendingHashtags(10),
      trendingTopics: await this.getTrendingTopics(10),
      currentNews: await this.getCurrentNews(5),
      engagementTips: [
        'Post consistently',
        'Engage with your audience',
        'Use relevant hashtags',
        'Share valuable content'
      ]
    };
  }

  // Categorize topics based on keywords
  categorizeTopic(title) {
    const techKeywords = ['ai', 'tech', 'software', 'app', 'digital', 'crypto', 'blockchain'];
    const businessKeywords = ['business', 'startup', 'entrepreneur', 'marketing', 'sales'];
    const lifestyleKeywords = ['health', 'fitness', 'food', 'travel', 'fashion', 'beauty'];
    
    const lowerTitle = title.toLowerCase();
    
    if (techKeywords.some(keyword => lowerTitle.includes(keyword))) return 'technology';
    if (businessKeywords.some(keyword => lowerTitle.includes(keyword))) return 'business';
    if (lifestyleKeywords.some(keyword => lowerTitle.includes(keyword))) return 'lifestyle';
    
    return 'general';
  }

  // Categorize news based on keywords
  categorizeNews(title) {
    const categories = {
      'technology': ['tech', 'ai', 'software', 'app', 'digital', 'crypto', 'blockchain'],
      'business': ['business', 'economy', 'market', 'stock', 'finance', 'startup'],
      'politics': ['president', 'congress', 'election', 'government', 'policy'],
      'sports': ['sports', 'football', 'basketball', 'soccer', 'baseball', 'olympics'],
      'entertainment': ['movie', 'music', 'celebrity', 'tv', 'show', 'film']
    };

    const lowerTitle = title.toLowerCase();
    
    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(keyword => lowerTitle.includes(keyword))) {
        return category;
      }
    }
    
    return 'general';
  }

  // Cache management
  getCachedData(key) {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    return null;
  }

  setCachedData(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  // Fallback data when scraping fails
  getFallbackHashtags() {
    return [
      { hashtag: '#AI', volume: 100000, category: 'technology' },
      { hashtag: '#Crypto', volume: 80000, category: 'technology' },
      { hashtag: '#Tech', volume: 60000, category: 'technology' },
      { hashtag: '#Business', volume: 50000, category: 'business' },
      { hashtag: '#Innovation', volume: 40000, category: 'general' }
    ];
  }

  getFallbackTopics() {
    return [
      { title: 'AI Revolution in Healthcare', subreddit: 'technology', score: 15000, category: 'technology' },
      { title: 'Cryptocurrency Market Update', subreddit: 'cryptocurrency', score: 12000, category: 'technology' },
      { title: 'Remote Work Best Practices', subreddit: 'work', score: 10000, category: 'business' },
      { title: 'Sustainable Technology Trends', subreddit: 'environment', score: 8000, category: 'technology' },
      { title: 'Digital Marketing Strategies', subreddit: 'marketing', score: 7000, category: 'business' }
    ];
  }

  getFallbackNews() {
    return [
      { title: 'AI Technology Advances in 2024', category: 'technology', source: 'Tech News' },
      { title: 'Cryptocurrency Market Trends', category: 'technology', source: 'Finance Today' },
      { title: 'Remote Work Revolution', category: 'business', source: 'Business Weekly' },
      { title: 'Sustainable Tech Innovations', category: 'technology', source: 'Green Tech' },
      { title: 'Digital Marketing Evolution', category: 'business', source: 'Marketing Daily' }
    ];
  }

  getFallbackInsights(platform) {
    return {
      bestPostingTimes: ['9:00 AM', '1:00 PM', '3:00 PM'],
      optimalLength: '150-280 characters',
      trendingHashtags: this.getFallbackHashtags().slice(0, 5),
      engagementTips: [
        'Post consistently',
        'Engage with your audience',
        'Use relevant hashtags',
        'Share valuable content'
      ],
      contentTypes: ['Text', 'Image', 'Video', 'Link']
    };
  }

  // Get all trending data for content generation
  async getTrendingData() {
    try {
      const [hashtags, topics, news, generalInsights] = await Promise.all([
        this.getTrendingHashtags(10),
        this.getTrendingTopics(10),
        this.getCurrentNews(5),
        this.getGeneralInsights()
      ]);

      return {
        hashtags,
        topics,
        news,
        insights: generalInsights,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Failed to get trending data:', error);
      return {
        hashtags: this.getFallbackHashtags(),
        topics: this.getFallbackTopics(),
        news: this.getFallbackNews(),
        insights: this.getFallbackInsights('general'),
        timestamp: new Date().toISOString()
      };
    }
  }

  isInitialized() {
    return this.initialized;
  }
}

export const dataScrapingService = new DataScrapingService();

