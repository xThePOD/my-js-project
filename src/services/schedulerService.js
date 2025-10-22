import cron from 'node-cron';
import { logger } from '../utils/logger.js';
import { llmService } from './llmService.js';
import { socialMediaService } from './socialMediaService.js';

class SchedulerService {
  constructor() {
    this.scheduledJobs = new Map();
    this.initialized = false;
  }

  async initialize() {
    try {
      logger.info('Initializing Scheduler Service...');
      
      // Load existing scheduled posts from storage (you can implement this later)
      await this.loadScheduledPosts();
      
      this.initialized = true;
      logger.info('Scheduler Service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Scheduler Service:', error);
      throw error;
    }
  }

  async loadScheduledPosts() {
    // TODO: Implement loading from database or file storage
    logger.info('Loading scheduled posts...');
    // For now, we'll start with an empty schedule
  }

  schedulePost(postConfig) {
    try {
      const {
        id,
        topic,
        platform,
        scheduleTime,
        tone = 'professional',
        maxLength = 280,
        timezone = 'America/New_York'
      } = postConfig;

      // Validate schedule time
      const scheduleDate = new Date(scheduleTime);
      if (isNaN(scheduleDate.getTime())) {
        throw new Error('Invalid schedule time provided');
      }

      // Check if the time is in the future
      if (scheduleDate <= new Date()) {
        throw new Error('Schedule time must be in the future');
      }

      // Create cron expression for the specific time
      const cronExpression = this.createCronExpression(scheduleDate, timezone);
      
      // Schedule the job
      const job = cron.schedule(cronExpression, async () => {
        try {
          logger.info(`Executing scheduled post: ${id}`);
          await this.executeScheduledPost(postConfig);
        } catch (error) {
          logger.error(`Failed to execute scheduled post ${id}:`, error);
        }
      }, {
        scheduled: false,
        timezone: timezone
      });

      // Store the job
      this.scheduledJobs.set(id, {
        job,
        config: postConfig,
        createdAt: new Date().toISOString()
      });

      // Start the job
      job.start();
      
      logger.info(`Scheduled post "${topic}" for ${platform} at ${scheduleTime}`);
      
      return {
        id,
        status: 'scheduled',
        scheduledFor: scheduleTime,
        message: 'Post successfully scheduled'
      };
    } catch (error) {
      logger.error('Failed to schedule post:', error);
      throw error;
    }
  }

  createCronExpression(date, timezone) {
    // Convert to the specified timezone and create cron expression
    const minute = date.getMinutes();
    const hour = date.getHours();
    const day = date.getDate();
    const month = date.getMonth() + 1; // JavaScript months are 0-indexed
    
    // For now, we'll use a simple daily schedule
    // You can enhance this to support more complex scheduling
    return `${minute} ${hour} * * *`;
  }

  async executeScheduledPost(postConfig) {
    try {
      const { id, topic, platform, tone, maxLength } = postConfig;
      
      logger.info(`Generating content for scheduled post: ${id}`);
      
      // Generate the post content using LLM
      const generatedPost = await llmService.generatePost(topic, platform, tone, maxLength);
      
      logger.info(`Posting to ${platform}: ${generatedPost.content.substring(0, 50)}...`);
      
      // Post to social media platform
      const result = await socialMediaService.postToPlatform(platform, generatedPost.content);
      
      // Remove the scheduled job after successful execution
      this.cancelScheduledPost(id);
      
      logger.info(`Successfully posted scheduled post ${id} to ${platform}`);
      
      return {
        id,
        status: 'posted',
        platform,
        content: generatedPost.content,
        postedAt: new Date().toISOString(),
        result
      };
    } catch (error) {
      logger.error(`Failed to execute scheduled post ${id}:`, error);
      
      // You might want to implement retry logic or notification here
      throw error;
    }
  }

  cancelScheduledPost(id) {
    const scheduledJob = this.scheduledJobs.get(id);
    if (scheduledJob) {
      scheduledJob.job.stop();
      scheduledJob.job.destroy();
      this.scheduledJobs.delete(id);
      logger.info(`Cancelled scheduled post: ${id}`);
      return true;
    }
    return false;
  }

  getScheduledPosts() {
    const posts = [];
    for (const [id, jobData] of this.scheduledJobs) {
      posts.push({
        id,
        ...jobData.config,
        createdAt: jobData.createdAt,
        status: 'scheduled'
      });
    }
    return posts;
  }

  getScheduledPost(id) {
    const jobData = this.scheduledJobs.get(id);
    if (jobData) {
      return {
        id,
        ...jobData.config,
        createdAt: jobData.createdAt,
        status: 'scheduled'
      };
    }
    return null;
  }

  // Schedule recurring posts (daily, weekly, etc.)
  scheduleRecurringPost(postConfig) {
    const {
      id,
      topic,
      platform,
      cronExpression,
      tone = 'professional',
      maxLength = 280,
      timezone = 'America/New_York'
    } = postConfig;

    try {
      // Validate cron expression
      if (!cron.validate(cronExpression)) {
        throw new Error('Invalid cron expression');
      }

      const job = cron.schedule(cronExpression, async () => {
        try {
          logger.info(`Executing recurring post: ${id}`);
          await this.executeRecurringPost(postConfig);
        } catch (error) {
          logger.error(`Failed to execute recurring post ${id}:`, error);
        }
      }, {
        scheduled: false,
        timezone: timezone
      });

      this.scheduledJobs.set(id, {
        job,
        config: postConfig,
        createdAt: new Date().toISOString(),
        isRecurring: true
      });

      job.start();
      
      logger.info(`Scheduled recurring post "${topic}" for ${platform} with expression: ${cronExpression}`);
      
      return {
        id,
        status: 'scheduled',
        cronExpression,
        message: 'Recurring post successfully scheduled'
      };
    } catch (error) {
      logger.error('Failed to schedule recurring post:', error);
      throw error;
    }
  }

  async executeRecurringPost(postConfig) {
    // Similar to executeScheduledPost but doesn't remove the job
    const { id, topic, platform, tone, maxLength } = postConfig;
    
    try {
      const generatedPost = await llmService.generatePost(topic, platform, tone, maxLength);
      const result = await socialMediaService.postToPlatform(platform, generatedPost.content);
      
      logger.info(`Successfully posted recurring post ${id} to ${platform}`);
      
      return {
        id,
        status: 'posted',
        platform,
        content: generatedPost.content,
        postedAt: new Date().toISOString(),
        result
      };
    } catch (error) {
      logger.error(`Failed to execute recurring post ${id}:`, error);
      throw error;
    }
  }

  shutdown() {
    logger.info('Shutting down scheduler service...');
    for (const [id, jobData] of this.scheduledJobs) {
      jobData.job.stop();
      jobData.job.destroy();
    }
    this.scheduledJobs.clear();
    logger.info('Scheduler service shutdown complete');
  }

  isInitialized() {
    return this.initialized;
  }
}

export const schedulerService = new SchedulerService();
