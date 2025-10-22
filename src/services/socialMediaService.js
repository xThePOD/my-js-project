import { logger } from '../utils/logger.js';
import { TwitterPlatform } from '../platforms/twitter.js';
import { LinkedInPlatform } from '../platforms/linkedin.js';
import { FacebookPlatform } from '../platforms/facebook.js';
import { authService } from './authService.js';

class SocialMediaService {
  constructor() {
    this.platforms = new Map();
    this.initialized = false;
  }

  async initialize() {
    try {
      logger.info('Initializing Social Media Service...');
      
      // Initialize available platforms
      await this.initializePlatforms();
      
      this.initialized = true;
      logger.info('Social Media Service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Social Media Service:', error);
      throw error;
    }
  }

  async initializePlatforms() {
    try {
      // Initialize platforms based on authentication status
      const connectedPlatforms = authService.getConnectedPlatforms();
      
      for (const platformName of connectedPlatforms) {
        await this.initializePlatform(platformName);
      }

      logger.info(`Initialized ${this.platforms.size} social media platforms`);
    } catch (error) {
      logger.error('Failed to initialize platforms:', error);
      throw error;
    }
  }

  async initializePlatform(platformName) {
    try {
      const connection = authService.getPlatformConnection(platformName);
      if (!connection) {
        logger.warn(`No connection found for ${platformName}`);
        return;
      }

      let platform;
      switch (platformName) {
        case 'twitter':
          platform = new TwitterPlatform();
          await platform.initialize(connection);
          break;
        case 'linkedin':
          platform = new LinkedInPlatform();
          await platform.initialize(connection);
          break;
        case 'facebook':
          platform = new FacebookPlatform();
          await platform.initialize(connection);
          break;
        default:
          logger.warn(`Unsupported platform: ${platformName}`);
          return;
      }

      this.platforms.set(platformName, platform);
      logger.info(`${platformName} platform initialized`);
    } catch (error) {
      logger.error(`Failed to initialize ${platformName} platform:`, error);
    }
  }

  async postToPlatform(platformName, content, options = {}) {
    if (!this.initialized) {
      throw new Error('Social Media Service not initialized');
    }

    const platform = this.platforms.get(platformName.toLowerCase());
    if (!platform) {
      throw new Error(`Platform ${platformName} not available or not configured`);
    }

    try {
      logger.info(`Posting to ${platformName}: ${content.substring(0, 50)}...`);
      
      const result = await platform.post(content, options);
      
      logger.info(`Successfully posted to ${platformName}`);
      
      return {
        platform: platformName,
        content,
        result,
        postedAt: new Date().toISOString()
      };
    } catch (error) {
      logger.error(`Failed to post to ${platformName}:`, error);
      throw error;
    }
  }

  async postToMultiplePlatforms(platforms, content, options = {}) {
    if (!this.initialized) {
      throw new Error('Social Media Service not initialized');
    }

    const results = [];
    const errors = [];

    // Post to all platforms in parallel for better performance
    const promises = platforms.map(async (platformName) => {
      try {
        const result = await this.postToPlatform(platformName, content, options);
        return { success: true, result };
      } catch (error) {
        return { 
          success: false, 
          error: { platform: platformName, error: error.message } 
        };
      }
    });

    const responses = await Promise.all(promises);

    responses.forEach(response => {
      if (response.success) {
        results.push(response.result);
      } else {
        errors.push(response.error);
      }
    });

    logger.info(`Multi-platform posting completed: ${results.length} successful, ${errors.length} failed`);

    return {
      successful: results,
      failed: errors,
      totalAttempted: platforms.length,
      successCount: results.length,
      failureCount: errors.length
    };
  }

  getAvailablePlatforms() {
    return Array.from(this.platforms.keys());
  }

  async connectPlatform(platformName) {
    try {
      logger.info(`Connecting to ${platformName}...`);
      
      // Simulate OAuth flow for development
      const connection = await authService.simulateOAuthFlow(platformName);
      
      // Initialize the platform with the new connection
      await this.initializePlatform(platformName);
      
      logger.info(`Successfully connected to ${platformName}`);
      return connection;
    } catch (error) {
      logger.error(`Failed to connect to ${platformName}:`, error);
      throw error;
    }
  }

  async disconnectPlatform(platformName) {
    try {
      logger.info(`Disconnecting from ${platformName}...`);
      
      // Remove from auth service
      await authService.disconnectPlatform(platformName);
      
      // Remove from platforms
      this.platforms.delete(platformName);
      
      logger.info(`Successfully disconnected from ${platformName}`);
      return true;
    } catch (error) {
      logger.error(`Failed to disconnect from ${platformName}:`, error);
      throw error;
    }
  }

  getConnectedPlatforms() {
    return authService.getConnectedPlatforms();
  }

  getPlatformStatus() {
    return authService.getAuthStatus();
  }

  getPlatformStatus(platformName) {
    const platform = this.platforms.get(platformName.toLowerCase());
    if (!platform) {
      return { available: false, reason: 'Platform not configured' };
    }
    
    return {
      available: true,
      initialized: platform.isInitialized(),
      name: platformName
    };
  }

  async testPlatformConnection(platformName) {
    const platform = this.platforms.get(platformName.toLowerCase());
    if (!platform) {
      throw new Error(`Platform ${platformName} not available`);
    }

    try {
      const result = await platform.testConnection();
      return {
        platform: platformName,
        status: 'connected',
        result
      };
    } catch (error) {
      return {
        platform: platformName,
        status: 'error',
        error: error.message
      };
    }
  }

  isInitialized() {
    return this.initialized;
  }
}

export const socialMediaService = new SocialMediaService();
