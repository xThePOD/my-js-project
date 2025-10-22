import { logger } from '../utils/logger.js';
import fs from 'fs/promises';
import path from 'path';

class BrandVoiceService {
  constructor() {
    this.voices = new Map();
    this.currentVoice = null;
    this.voicesFile = 'brand-voices.json';
    this.initialized = false;
  }

  async initialize() {
    try {
      await this.loadVoices();
      
      // Create default voice if none exist
      if (this.voices.size === 0) {
        await this.createDefaultVoice();
      }
      
      // Set first voice as current if none selected
      if (!this.currentVoice && this.voices.size > 0) {
        this.currentVoice = Array.from(this.voices.keys())[0];
      }
      
      this.initialized = true;
      logger.info(`Brand Voice Service initialized with ${this.voices.size} voices`);
    } catch (error) {
      logger.error('Failed to initialize Brand Voice Service:', error);
      throw error;
    }
  }

  async loadVoices() {
    try {
      const data = await fs.readFile(this.voicesFile, 'utf8');
      const voicesData = JSON.parse(data);
      
      this.voices.clear();
      for (const [id, voice] of Object.entries(voicesData.voices)) {
        this.voices.set(id, voice);
      }
      
      this.currentVoice = voicesData.currentVoice || null;
    } catch (error) {
      if (error.code === 'ENOENT') {
        // File doesn't exist, start with empty voices
        logger.info('No existing brand voices file found, starting fresh');
      } else {
        throw error;
      }
    }
  }

  async saveVoices() {
    try {
      const voicesData = {
        voices: Object.fromEntries(this.voices),
        currentVoice: this.currentVoice
      };
      
      await fs.writeFile(this.voicesFile, JSON.stringify(voicesData, null, 2));
      logger.info('Brand voices saved successfully');
    } catch (error) {
      logger.error('Failed to save brand voices:', error);
      throw error;
    }
  }

  async createDefaultVoice() {
    const defaultVoice = {
      id: 'default',
      name: 'My Personal Brand',
      description: 'Your personal brand voice',
      tone: 'professional',
      personality: 'friendly and approachable',
      languageStyle: 'conversational',
      targetAudience: 'general audience',
      contentThemes: ['technology', 'business', 'lifestyle'],
      sampleContent: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    this.voices.set('default', defaultVoice);
    this.currentVoice = 'default';
    await this.saveVoices();
    
    logger.info('Default brand voice created');
  }

  async createVoice(voiceData) {
    const id = `voice_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const voice = {
      id,
      name: voiceData.name || 'New Voice',
      description: voiceData.description || '',
      tone: voiceData.tone || 'professional',
      personality: voiceData.personality || 'friendly',
      languageStyle: voiceData.languageStyle || 'conversational',
      targetAudience: voiceData.targetAudience || 'general audience',
      contentThemes: voiceData.contentThemes || [],
      sampleContent: voiceData.sampleContent || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    this.voices.set(id, voice);
    await this.saveVoices();
    
    logger.info(`Created new brand voice: ${voice.name}`);
    return voice;
  }

  async updateVoice(id, updates) {
    if (!this.voices.has(id)) {
      throw new Error(`Voice with id ${id} not found`);
    }
    
    const voice = this.voices.get(id);
    const updatedVoice = {
      ...voice,
      ...updates,
      id, // Ensure ID doesn't change
      updatedAt: new Date().toISOString()
    };
    
    this.voices.set(id, updatedVoice);
    await this.saveVoices();
    
    logger.info(`Updated brand voice: ${updatedVoice.name}`);
    return updatedVoice;
  }

  async deleteVoice(id) {
    if (!this.voices.has(id)) {
      throw new Error(`Voice with id ${id} not found`);
    }
    
    if (this.voices.size <= 1) {
      throw new Error('Cannot delete the last remaining voice');
    }
    
    const voice = this.voices.get(id);
    this.voices.delete(id);
    
    // If we deleted the current voice, switch to another one
    if (this.currentVoice === id) {
      this.currentVoice = Array.from(this.voices.keys())[0];
    }
    
    await this.saveVoices();
    
    logger.info(`Deleted brand voice: ${voice.name}`);
    return true;
  }

  setCurrentVoice(id) {
    if (!this.voices.has(id)) {
      throw new Error(`Voice with id ${id} not found`);
    }
    
    this.currentVoice = id;
    logger.info(`Switched to brand voice: ${this.voices.get(id).name}`);
  }

  getCurrentVoice() {
    if (!this.currentVoice || !this.voices.has(this.currentVoice)) {
      return null;
    }
    
    return this.voices.get(this.currentVoice);
  }

  getAllVoices() {
    return Array.from(this.voices.values());
  }

  getVoice(id) {
    return this.voices.get(id);
  }

  isInitialized() {
    return this.initialized;
  }

  // Generate brand voice prompt for AI
  getBrandVoicePrompt() {
    const currentVoice = this.getCurrentVoice();
    if (!currentVoice) {
      return '';
    }
    
    return `
BRAND VOICE PROFILE:
- Name: ${currentVoice.name}
- Tone: ${currentVoice.tone}
- Personality: ${currentVoice.personality}
- Language Style: ${currentVoice.languageStyle}
- Target Audience: ${currentVoice.targetAudience}
- Content Themes: ${currentVoice.contentThemes.join(', ')}

Write in this specific brand voice. Match the tone, personality, and language style described above.`;
  }
}

export const brandVoiceService = new BrandVoiceService();
