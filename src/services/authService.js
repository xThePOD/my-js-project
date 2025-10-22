import { logger } from '../utils/logger.js';

class AuthService {
  constructor() {
    this.initialized = false;
    this.connectedPlatforms = new Map();
    this.oauthConfigs = {
      twitter: {
        clientId: process.env.TWITTER_CLIENT_ID,
        clientSecret: process.env.TWITTER_CLIENT_SECRET,
        callbackUrl: process.env.TWITTER_CALLBACK_URL || 'http://localhost:3000/auth/twitter/callback'
      },
      linkedin: {
        clientId: process.env.LINKEDIN_CLIENT_ID,
        clientSecret: process.env.LINKEDIN_CLIENT_SECRET,
        callbackUrl: process.env.LINKEDIN_CALLBACK_URL || 'http://localhost:3000/auth/linkedin/callback'
      },
      facebook: {
        clientId: process.env.FACEBOOK_CLIENT_ID,
        clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
        callbackUrl: process.env.FACEBOOK_CALLBACK_URL || 'http://localhost:3000/auth/facebook/callback'
      }
    };
  }

  async initialize() {
    try {
      logger.info('Initializing Authentication Service...');
      
      // Load existing connections from storage (in production, use a database)
      await this.loadStoredConnections();
      
      this.initialized = true;
      logger.info('Authentication Service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Authentication Service:', error);
      throw error;
    }
  }

  async loadStoredConnections() {
    // In a real application, this would load from a database
    // For now, we'll use a simple in-memory storage
    try {
      // Check if we have stored tokens (in production, use secure storage)
      const storedConnections = process.env.STORED_CONNECTIONS ? 
        JSON.parse(process.env.STORED_CONNECTIONS) : {};
      
      for (const [platform, connection] of Object.entries(storedConnections)) {
        if (this.isValidConnection(connection)) {
          this.connectedPlatforms.set(platform, connection);
          logger.info(`Loaded stored connection for ${platform}`);
        }
      }
    } catch (error) {
      logger.warn('Failed to load stored connections:', error.message);
    }
  }

  isValidConnection(connection) {
    return connection && 
           connection.accessToken && 
           connection.refreshToken && 
           connection.expiresAt > Date.now();
  }

  getConnectedPlatforms() {
    return Array.from(this.connectedPlatforms.keys());
  }

  isPlatformConnected(platform) {
    return this.connectedPlatforms.has(platform);
  }

  getPlatformConnection(platform) {
    return this.connectedPlatforms.get(platform);
  }

  async connectPlatform(platform, authData) {
    try {
      if (!this.oauthConfigs[platform]) {
        throw new Error(`Unsupported platform: ${platform}`);
      }

      // Store the connection
      const connection = {
        platform,
        accessToken: authData.accessToken,
        refreshToken: authData.refreshToken,
        expiresAt: authData.expiresAt || (Date.now() + 3600000), // 1 hour default
        userInfo: authData.userInfo || {},
        connectedAt: new Date().toISOString()
      };

      this.connectedPlatforms.set(platform, connection);
      
      // In production, save to database
      await this.saveConnection(connection);
      
      logger.info(`Successfully connected to ${platform}`);
      return connection;
    } catch (error) {
      logger.error(`Failed to connect to ${platform}:`, error);
      throw error;
    }
  }

  async disconnectPlatform(platform) {
    try {
      if (this.connectedPlatforms.has(platform)) {
        this.connectedPlatforms.delete(platform);
        
        // In production, remove from database
        await this.removeConnection(platform);
        
        logger.info(`Successfully disconnected from ${platform}`);
        return true;
      }
      return false;
    } catch (error) {
      logger.error(`Failed to disconnect from ${platform}:`, error);
      throw error;
    }
  }

  async saveConnection(connection) {
    // In production, save to database
    // For now, we'll just log it
    logger.info(`Saving connection for ${connection.platform}`);
  }

  async removeConnection(platform) {
    // In production, remove from database
    // For now, we'll just log it
    logger.info(`Removing connection for ${platform}`);
  }

  async refreshToken(platform) {
    try {
      const connection = this.connectedPlatforms.get(platform);
      if (!connection) {
        throw new Error(`No connection found for ${platform}`);
      }

      // Check if token needs refresh
      if (connection.expiresAt > Date.now()) {
        return connection; // Token is still valid
      }

      // In production, implement actual token refresh logic
      logger.info(`Refreshing token for ${platform}`);
      
      // For now, we'll simulate a refresh
      connection.expiresAt = Date.now() + 3600000; // 1 hour
      this.connectedPlatforms.set(platform, connection);
      
      return connection;
    } catch (error) {
      logger.error(`Failed to refresh token for ${platform}:`, error);
      throw error;
    }
  }

  getOAuthConfig(platform) {
    return this.oauthConfigs[platform];
  }

  getAuthStatus() {
    const status = {};
    for (const platform of ['twitter', 'linkedin', 'facebook']) {
      status[platform] = {
        connected: this.isPlatformConnected(platform),
        connection: this.getPlatformConnection(platform)
      };
    }
    return status;
  }

  // Simulate OAuth flow for development
  async simulateOAuthFlow(platform) {
    try {
      logger.info(`Simulating OAuth flow for ${platform}`);
      
      // Simulate successful authentication
      const mockAuthData = {
        accessToken: `mock_${platform}_access_token_${Date.now()}`,
        refreshToken: `mock_${platform}_refresh_token_${Date.now()}`,
        expiresAt: Date.now() + 3600000, // 1 hour
        userInfo: {
          id: `mock_${platform}_user_${Date.now()}`,
          username: `mock_${platform}_user`,
          displayName: `Mock ${platform.charAt(0).toUpperCase() + platform.slice(1)} User`,
          email: `mock@${platform}.com`
        }
      };

      return await this.connectPlatform(platform, mockAuthData);
    } catch (error) {
      logger.error(`Failed to simulate OAuth flow for ${platform}:`, error);
      throw error;
    }
  }

  isInitialized() {
    return this.initialized;
  }
}

export const authService = new AuthService();

