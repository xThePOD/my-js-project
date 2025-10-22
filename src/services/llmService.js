import OpenAI from 'openai';
import { logger } from '../utils/logger.js';
import { dataScrapingService } from './dataScrapingService.js';
import { brandVoiceService } from './brandVoiceService.js';

class LLMService {
  constructor() {
    this.openai = null;
    this.initialized = false;
  }

  async initialize() {
    try {
      if (!process.env.OPENAI_API_KEY) {
        throw new Error('OPENAI_API_KEY is required');
      }

      this.openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      // Test the connection
      await this.testConnection();
      this.initialized = true;
      logger.info('LLM Service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize LLM Service:', error);
      throw error;
    }
  }

  async testConnection() {
    try {
      const response = await this.openai.models.list();
      logger.info(`Connected to OpenAI API. Available models: ${response.data.length}`);
      return true;
    } catch (error) {
      logger.error('OpenAI API connection test failed:', error);
      throw error;
    }
  }

  async generatePost(topic, platform, tone = 'professional', maxLength = 280, contentType = 'general', useTrendingData = true) {
    if (!this.initialized) {
      throw new Error('LLM Service not initialized');
    }

    try {
      let trendingData = null;
      if (useTrendingData) {
        try {
          trendingData = await dataScrapingService.getTrendingData();
        } catch (error) {
          logger.warn('Failed to fetch trending data, proceeding without it:', error.message);
        }
      }

      const prompt = this.buildEnhancedPrompt(topic, platform, tone, maxLength, contentType, trendingData);
      
      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: "You are a viral social media expert who creates highly engaging, platform-appropriate posts that get maximum engagement. You understand trending topics, viral content patterns, and platform-specific algorithms. Always follow character limits and create content that stops the scroll."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        max_tokens: Math.min(maxLength * 2, 500), // Rough estimate for token limit
        temperature: 0.8, // Increased for more creativity
      });

      const generatedText = completion.choices[0].message.content.trim();
      
      logger.info(`Generated ${contentType} post for ${platform}: ${generatedText.substring(0, 50)}...`);
      
      return {
        content: generatedText,
        platform,
        topic,
        tone,
        contentType,
        trendingDataUsed: !!trendingData,
        generatedAt: new Date().toISOString(),
        model: "gpt-3.5-turbo"
      };
    } catch (error) {
      logger.error('Failed to generate post:', error);
      throw error;
    }
  }

  buildEnhancedPrompt(topic, platform, tone, maxLength, contentType, trendingData) {
    const platformGuidelines = {
      twitter: "Keep it concise, use hashtags sparingly (1-2 max), and make it engaging for quick consumption. Use hooks that make people stop scrolling.",
      linkedin: "Professional tone, longer form content is acceptable, focus on industry insights or career advice. Position as a thought leader.",
      facebook: "Conversational tone, can be longer, encourage engagement with questions or calls-to-action. Use emotional hooks.",
      instagram: "Visual-first thinking, use relevant hashtags (5-10), focus on storytelling and aesthetics. Make it shareable."
    };

    const toneGuidelines = {
      professional: "Use a formal, business-appropriate tone with industry terminology. Sound authoritative and credible.",
      casual: "Use a friendly, conversational tone with everyday language. Be relatable and approachable.",
      enthusiastic: "Use an energetic, positive tone with exclamation points and active language. Show passion and excitement.",
      informative: "Use a clear, educational tone with facts and insights. Be helpful and valuable.",
      controversial: "Use a thought-provoking tone that challenges conventional wisdom. Be bold but respectful.",
      viral: "Use hooks, surprises, and emotional triggers. Make it impossible to ignore."
    };

    const contentTypeGuidelines = {
      viral: "Create content that will go viral. Use hooks, controversy, surprising facts, or emotional triggers. Make it shareable and memorable.",
      educational: "Create educational content that teaches something valuable. Use simple explanations, examples, and actionable insights.",
      story: "Create a personal story or narrative that people can relate to. Use storytelling techniques and emotional connection.",
      news: "Create news-style content with current information. Use journalistic style with facts and updates.",
      question: "Create content that asks engaging questions to encourage discussion and comments.",
      list: "Create list-style content with numbered points or bullet points. Make it scannable and valuable.",
      tutorial: "Create step-by-step tutorial content that teaches how to do something. Be clear and actionable.",
      opinion: "Create opinion-based content that shares a unique perspective. Be bold and thought-provoking."
    };

    let trendingContext = '';
    if (trendingData) {
      const trendingHashtags = trendingData.hashtags.slice(0, 3).map(h => h.hashtag).join(', ');
      const trendingTopics = trendingData.topics.slice(0, 2).map(t => t.title).join(', ');
      
      trendingContext = `
TRENDING CONTEXT (use these to make your content more relevant):
- Trending hashtags: ${trendingHashtags}
- Trending topics: ${trendingTopics}
- Current news: ${trendingData.news.slice(0, 2).map(n => n.title).join(', ')}

Use these trending elements to make your content more timely and engaging.`;
    }

    const brandVoicePrompt = brandVoiceService.getBrandVoicePrompt();
    
    return `Create a ${tone} ${contentType} social media post for ${platform} about "${topic}".

IMPORTANT: The post MUST be specifically about "${topic}". Do not change the topic to something else.

${brandVoicePrompt}

Platform guidelines: ${platformGuidelines[platform.toLowerCase()] || 'Follow general social media best practices.'}
Tone guidelines: ${toneGuidelines[tone.toLowerCase()] || 'Use a balanced, engaging tone.'}
Content type guidelines: ${contentTypeGuidelines[contentType.toLowerCase()] || 'Create engaging, valuable content.'}
Character limit: ${maxLength} characters
${trendingContext}

REQUIREMENTS:
- Stay within the character limit
- Make it highly engaging and platform-appropriate
- Use trending elements ONLY if they are relevant to "${topic}"
- Include relevant hashtags if suitable for the platform
- End with a strong call-to-action when appropriate
- Create content that stops the scroll and encourages engagement
- Avoid controversial or sensitive topics
- Make it shareable and memorable
- FOCUS ON THE SPECIFIC TOPIC: "${topic}"
- Write in the brand voice style specified above

Generate the post now:`;
  }

  buildPrompt(topic, platform, tone, maxLength) {
    return this.buildEnhancedPrompt(topic, platform, tone, maxLength, 'general', null);
  }

  async generateMultiplePosts(topics, platform, tone = 'professional', maxLength = 280) {
    const posts = [];
    
    for (const topic of topics) {
      try {
        const post = await this.generatePost(topic, platform, tone, maxLength);
        posts.push(post);
        
        // Add a small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        logger.error(`Failed to generate post for topic "${topic}":`, error);
        posts.push({
          content: `Failed to generate post for: ${topic}`,
          platform,
          topic,
          tone,
          error: error.message,
          generatedAt: new Date().toISOString()
        });
      }
    }
    
    return posts;
  }

  isInitialized() {
    return this.initialized;
  }
}

export const llmService = new LLMService();
