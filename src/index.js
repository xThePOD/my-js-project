import express from 'express';
import dotenv from 'dotenv';
import { logger } from './utils/logger.js';
import { schedulerService } from './services/schedulerService.js';
import { llmService } from './services/llmService.js';
import { socialMediaService } from './services/socialMediaService.js';
import { dataScrapingService } from './services/dataScrapingService.js';
import { authService } from './services/authService.js';
import { brandVoiceService } from './services/brandVoiceService.js';

// Load environment variables
dotenv.config({ path: 'local.env' });

// Debug: Check if environment variables are loaded
console.log('Environment check:');
console.log('OPENAI_API_KEY exists:', !!process.env.OPENAI_API_KEY);
console.log('OPENAI_API_KEY length:', process.env.OPENAI_API_KEY ? process.env.OPENAI_API_KEY.length : 0);
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('PORT:', process.env.PORT);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static('public'));

// Routes
app.get('/', (req, res) => {
  res.sendFile('index.html', { root: 'public' });
});

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API Routes
app.get('/api/status', (req, res) => {
  res.json({
    llmService: llmService.isInitialized(),
    socialMediaService: socialMediaService.isInitialized(),
    schedulerService: schedulerService.isInitialized(),
    dataScrapingService: dataScrapingService.isInitialized(),
    authService: authService.isInitialized(),
    brandVoiceService: brandVoiceService.isInitialized(),
    availablePlatforms: socialMediaService.getAvailablePlatforms(),
    connectedPlatforms: socialMediaService.getConnectedPlatforms(),
    scheduledPosts: schedulerService.getScheduledPosts().length,
    currentBrandVoice: brandVoiceService.getCurrentVoice()
  });
});

app.post('/api/posts/generate', async (req, res) => {
  try {
    if (!llmService.isInitialized()) {
      return res.status(503).json({
        error: 'LLM service not available',
        message: 'Please configure OPENAI_API_KEY in your environment'
      });
    }

    const { 
      topic, 
      platform, 
      tone = 'professional', 
      maxLength = 280, 
      contentType = 'general',
      useTrendingData = true 
    } = req.body;
    
    if (!topic || !platform) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'topic and platform are required'
      });
    }

    const post = await llmService.generatePost(topic, platform, tone, maxLength, contentType, useTrendingData);
    res.json(post);
  } catch (error) {
    logger.error('Failed to generate post:', error);
    res.status(500).json({
      error: 'Failed to generate post',
      message: error.message
    });
  }
});

app.post('/api/schedule', async (req, res) => {
  try {
    const {
      topic,
      platform,
      scheduleTime,
      tone = 'professional',
      maxLength = 280,
      timezone = 'America/New_York'
    } = req.body;

    if (!topic || !platform || !scheduleTime) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'topic, platform, and scheduleTime are required'
      });
    }

    const postId = `post_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const result = await schedulerService.schedulePost({
      id: postId,
      topic,
      platform,
      scheduleTime,
      tone,
      maxLength,
      timezone
    });

    res.json(result);
  } catch (error) {
    logger.error('Failed to schedule post:', error);
    res.status(500).json({
      error: 'Failed to schedule post',
      message: error.message
    });
  }
});

app.get('/api/schedule', (req, res) => {
  try {
    const scheduledPosts = schedulerService.getScheduledPosts();
    res.json({
      posts: scheduledPosts,
      count: scheduledPosts.length
    });
  } catch (error) {
    logger.error('Failed to get scheduled posts:', error);
    res.status(500).json({
      error: 'Failed to get scheduled posts',
      message: error.message
    });
  }
});

app.delete('/api/schedule/:id', (req, res) => {
  try {
    const { id } = req.params;
    const cancelled = schedulerService.cancelScheduledPost(id);
    
    if (cancelled) {
      res.json({ message: 'Post cancelled successfully', id });
    } else {
      res.status(404).json({ error: 'Scheduled post not found', id });
    }
  } catch (error) {
    logger.error('Failed to cancel scheduled post:', error);
    res.status(500).json({
      error: 'Failed to cancel scheduled post',
      message: error.message
    });
  }
});

// New endpoints for enhanced features
app.get('/api/trending', async (req, res) => {
  try {
    const trendingData = await dataScrapingService.getTrendingData();
    res.json(trendingData);
  } catch (error) {
    logger.error('Failed to get trending data:', error);
    res.status(500).json({
      error: 'Failed to get trending data',
      message: error.message
    });
  }
});

app.get('/api/trending/hashtags', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const hashtags = await dataScrapingService.getTrendingHashtags(limit);
    res.json({ hashtags });
  } catch (error) {
    logger.error('Failed to get trending hashtags:', error);
    res.status(500).json({
      error: 'Failed to get trending hashtags',
      message: error.message
    });
  }
});

app.get('/api/trending/topics', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const topics = await dataScrapingService.getTrendingTopics(limit);
    res.json({ topics });
  } catch (error) {
    logger.error('Failed to get trending topics:', error);
    res.status(500).json({
      error: 'Failed to get trending topics',
      message: error.message
    });
  }
});

app.get('/api/trending/news', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const news = await dataScrapingService.getCurrentNews(limit);
    res.json({ news });
  } catch (error) {
    logger.error('Failed to get current news:', error);
    res.status(500).json({
      error: 'Failed to get current news',
      message: error.message
    });
  }
});

app.get('/api/insights/:platform', async (req, res) => {
  try {
    const { platform } = req.params;
    const insights = await dataScrapingService.getPlatformInsights(platform);
    res.json(insights);
  } catch (error) {
    logger.error(`Failed to get ${platform} insights:`, error);
    res.status(500).json({
      error: `Failed to get ${platform} insights`,
      message: error.message
    });
  }
});

// Authentication endpoints
app.get('/api/auth/status', (req, res) => {
  try {
    const authStatus = authService.getAuthStatus();
    res.json(authStatus);
  } catch (error) {
    logger.error('Failed to get auth status:', error);
    res.status(500).json({
      error: 'Failed to get auth status',
      message: error.message
    });
  }
});

app.post('/api/auth/connect/:platform', async (req, res) => {
  try {
    const { platform } = req.params;
    
    if (!['twitter', 'linkedin', 'facebook'].includes(platform)) {
      return res.status(400).json({
        error: 'Invalid platform',
        message: 'Supported platforms: twitter, linkedin, facebook'
      });
    }

    const connection = await socialMediaService.connectPlatform(platform);
    
    res.json({
      success: true,
      platform,
      connection,
      message: `Successfully connected to ${platform}`
    });
  } catch (error) {
    logger.error(`Failed to connect to ${req.params.platform}:`, error);
    res.status(500).json({
      error: 'Failed to connect to platform',
      message: error.message
    });
  }
});

app.post('/api/auth/disconnect/:platform', async (req, res) => {
  try {
    const { platform } = req.params;
    
    if (!['twitter', 'linkedin', 'facebook'].includes(platform)) {
      return res.status(400).json({
        error: 'Invalid platform',
        message: 'Supported platforms: twitter, linkedin, facebook'
      });
    }

    const success = await socialMediaService.disconnectPlatform(platform);
    
    if (success) {
      res.json({
        success: true,
        platform,
        message: `Successfully disconnected from ${platform}`
      });
    } else {
      res.status(404).json({
        error: 'Platform not connected',
        message: `${platform} is not currently connected`
      });
    }
  } catch (error) {
    logger.error(`Failed to disconnect from ${req.params.platform}:`, error);
    res.status(500).json({
      error: 'Failed to disconnect from platform',
      message: error.message
    });
  }
});

// Brand Voice Management endpoints
app.get('/api/brand-voices', (req, res) => {
  try {
    const voices = brandVoiceService.getAllVoices();
    const currentVoice = brandVoiceService.getCurrentVoice();
    
    res.json({
      voices,
      currentVoice,
      count: voices.length
    });
  } catch (error) {
    logger.error('Failed to get brand voices:', error);
    res.status(500).json({
      error: 'Failed to get brand voices',
      message: error.message
    });
  }
});

app.post('/api/brand-voices', async (req, res) => {
  try {
    const voice = await brandVoiceService.createVoice(req.body);
    res.json(voice);
  } catch (error) {
    logger.error('Failed to create brand voice:', error);
    res.status(500).json({
      error: 'Failed to create brand voice',
      message: error.message
    });
  }
});

app.put('/api/brand-voices/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const voice = await brandVoiceService.updateVoice(id, req.body);
    res.json(voice);
  } catch (error) {
    logger.error('Failed to update brand voice:', error);
    res.status(500).json({
      error: 'Failed to update brand voice',
      message: error.message
    });
  }
});

app.delete('/api/brand-voices/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await brandVoiceService.deleteVoice(id);
    res.json({ message: 'Brand voice deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete brand voice:', error);
    res.status(500).json({
      error: 'Failed to delete brand voice',
      message: error.message
    });
  }
});

app.post('/api/brand-voices/:id/select', (req, res) => {
  try {
    const { id } = req.params;
    brandVoiceService.setCurrentVoice(id);
    const currentVoice = brandVoiceService.getCurrentVoice();
    res.json({ 
      message: 'Brand voice selected successfully',
      currentVoice 
    });
  } catch (error) {
    logger.error('Failed to select brand voice:', error);
    res.status(500).json({
      error: 'Failed to select brand voice',
      message: error.message
    });
  }
});

// Multi-platform posting endpoint
app.post('/api/posts/multi-platform', async (req, res) => {
  try {
    if (!llmService.isInitialized()) {
      return res.status(503).json({
        error: 'LLM service not available',
        message: 'Please configure OPENAI_API_KEY in your environment'
      });
    }

    const { 
      topic, 
      platforms, 
      tone = 'professional', 
      maxLength = 280, 
      contentType = 'general',
      useTrendingData = true 
    } = req.body;
    
    if (!topic || !platforms || !Array.isArray(platforms) || platforms.length === 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'topic and platforms (array) are required'
      });
    }

    // Check if all platforms are connected
    const connectedPlatforms = socialMediaService.getConnectedPlatforms();
    const unavailablePlatforms = platforms.filter(p => !connectedPlatforms.includes(p));
    
    if (unavailablePlatforms.length > 0) {
      return res.status(400).json({
        error: 'Platforms not connected',
        message: `Please connect to: ${unavailablePlatforms.join(', ')}`,
        unavailablePlatforms
      });
    }

    // Generate content
    const generatedPost = await llmService.generatePost(topic, platforms[0], tone, maxLength, contentType, useTrendingData);
    
    // Post to all platforms
    const results = await socialMediaService.postToMultiplePlatforms(platforms, generatedPost.content);
    
    res.json({
      generatedPost,
      postingResults: results,
      platforms,
      postedAt: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Failed to post to multiple platforms:', error);
    res.status(500).json({
      error: 'Failed to post to multiple platforms',
      message: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `Route ${req.originalUrl} not found`
  });
});

// Initialize services
async function initializeServices() {
  try {
    logger.info('Initializing services...');
    
    // Initialize authentication service
    await authService.initialize();
    logger.info('Authentication service initialized');
    
    // Initialize data scraping service
    await dataScrapingService.initialize();
    logger.info('Data scraping service initialized');
    
    // Initialize LLM service (optional for development)
    try {
      await llmService.initialize();
      logger.info('LLM service initialized');
    } catch (error) {
      logger.warn('LLM service not available (missing API key):', error.message);
    }
    
    // Initialize social media service
    await socialMediaService.initialize();
    logger.info('Social media service initialized');
    
    // Initialize scheduler
    await schedulerService.initialize();
    logger.info('Scheduler service initialized');
    
    // Initialize brand voice service
    await brandVoiceService.initialize();
    logger.info('Brand voice service initialized');
    
    logger.info('Core services initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize services:', error);
    process.exit(1);
  }
}

// Start server
async function startServer() {
  try {
    await initializeServices();
    
    app.listen(PORT, () => {
      logger.info(`🚀 Social Media Automation Tool running on port ${PORT}`);
      logger.info(`📱 Health check: http://localhost:${PORT}/health`);
      logger.info(`🤖 Ready to automate your social media posts!`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Received SIGINT, shutting down gracefully...');
  schedulerService.shutdown();
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Received SIGTERM, shutting down gracefully...');
  schedulerService.shutdown();
  process.exit(0);
});

// Start the application
startServer();
