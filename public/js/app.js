// Social Media Automation Tool - Frontend JavaScript

class SocialMediaApp {
    constructor() {
        this.apiBase = '';
        this.currentTab = 'generate';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadSystemStatus();
        this.loadBrandVoices();
        this.setDefaultDateTime();
        this.loadScheduledPosts();
    }

    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        // Form submissions
        document.getElementById('generateForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.generatePost();
        });

        document.getElementById('scheduleForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.schedulePost();
        });

        // Trending data refresh
        document.getElementById('refreshTrending').addEventListener('click', () => {
            this.loadTrendingData();
        });

        // Platform insights buttons
        document.querySelectorAll('.insight-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.loadPlatformInsights(e.target.dataset.platform);
            });
        });

        // Platform connection buttons
        document.querySelectorAll('.connect-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.connectPlatform(e.target.dataset.platform);
            });
        });

        // Platform disconnection buttons
        document.querySelectorAll('.disconnect-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.disconnectPlatform(e.target.dataset.platform);
            });
        });

        // Button actions
        document.getElementById('copyPost').addEventListener('click', () => {
            this.copyToClipboard();
        });

        document.getElementById('scheduleGenerated').addEventListener('click', () => {
            this.scheduleGeneratedPost();
        });

        document.getElementById('refreshPosts').addEventListener('click', () => {
            this.loadScheduledPosts();
        });

        // Platform change handlers
        document.getElementById('platform').addEventListener('change', (e) => {
            this.updateMaxLength(e.target.value);
        });

        document.getElementById('schedulePlatform').addEventListener('change', (e) => {
            this.updateScheduleMaxLength(e.target.value);
        });
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab panels
        document.querySelectorAll('.tab-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');

        this.currentTab = tabName;

        // Load data for specific tabs
        if (tabName === 'manage') {
            this.loadScheduledPosts();
        } else if (tabName === 'trending') {
            this.loadTrendingData();
        } else if (tabName === 'platforms') {
            this.loadPlatformStatus();
        }
    }

    async loadSystemStatus() {
        try {
            const response = await fetch('/api/status');
            const status = await response.json();

            this.updateStatusDisplay(status);
        } catch (error) {
            console.error('Failed to load system status:', error);
            this.showToast('Failed to load system status', 'error');
        }
    }

    async loadBrandVoices() {
        try {
            const response = await fetch('/api/brand-voices');
            const data = await response.json();

            this.updateBrandVoiceSelector(data.voices, data.currentVoice);
        } catch (error) {
            console.error('Failed to load brand voices:', error);
            this.showToast('Failed to load brand voices', 'error');
        }
    }

    updateBrandVoiceSelector(voices, currentVoice) {
        const selector = document.getElementById('brandVoice');
        
        if (!selector) return;

        // Clear existing options
        selector.innerHTML = '';

        if (voices.length === 0) {
            selector.innerHTML = '<option value="">No voices available</option>';
            return;
        }

        // Add voice options
        voices.forEach(voice => {
            const option = document.createElement('option');
            option.value = voice.id;
            option.textContent = voice.name;
            option.selected = voice.id === currentVoice?.id;
            selector.appendChild(option);
        });

        // Add change listener
        selector.addEventListener('change', (e) => {
            this.selectBrandVoice(e.target.value);
        });
    }

    async selectBrandVoice(voiceId) {
        try {
            const response = await fetch(`/api/brand-voices/${voiceId}/select`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (response.ok) {
                const result = await response.json();
                this.showToast(`Switched to ${result.currentVoice.name}`, 'success');
            } else {
                this.showToast('Failed to switch brand voice', 'error');
            }
        } catch (error) {
            console.error('Error switching brand voice:', error);
            this.showToast('Failed to switch brand voice', 'error');
        }
    }

    updateStatusDisplay(status) {
        // Update status indicator
        const statusDot = document.querySelector('.status-dot');
        const statusText = document.querySelector('.status-text');
        
        if (status.llmService && status.socialMediaService && status.schedulerService) {
            statusDot.classList.remove('disconnected');
            statusText.textContent = 'All systems operational';
        } else {
            statusDot.classList.add('disconnected');
            statusText.textContent = 'Some services unavailable';
        }

        // Update status cards
        document.getElementById('llmStatusText').textContent = status.llmService ? 'Connected' : 'Not configured';
        document.getElementById('llmStatus').classList.toggle('connected', status.llmService);
        
        document.getElementById('platformsCount').textContent = status.availablePlatforms.length;
        document.getElementById('schedulerStatusText').textContent = status.schedulerService ? 'Active' : 'Inactive';
        document.getElementById('scheduledCount').textContent = status.scheduledPosts;
        
        // Update brand voice status
        if (status.currentBrandVoice) {
            const brandVoiceStatus = document.getElementById('brandVoiceStatus');
            if (brandVoiceStatus) {
                brandVoiceStatus.textContent = status.currentBrandVoice.name;
            }
        }
    }

    async generatePost() {
        const formData = new FormData(document.getElementById('generateForm'));
        const data = Object.fromEntries(formData.entries());

        // Add new parameters with defaults
        data.contentType = data.contentType || 'general';
        data.useTrendingData = true;

        this.showLoading(true);

        try {
            const response = await fetch('/api/posts/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.displayGeneratedPost(result);
                this.showToast('Post generated successfully!', 'success');
            } else {
                this.showToast(result.message || 'Failed to generate post', 'error');
            }
        } catch (error) {
            console.error('Error generating post:', error);
            this.showToast('Network error. Please try again.', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    displayGeneratedPost(post) {
        const container = document.getElementById('generatedPost');
        const content = document.getElementById('postContent');
        
        content.textContent = post.content;
        container.style.display = 'block';
        
        // Store the post data for scheduling
        this.generatedPost = post;
    }

    async schedulePost() {
        const formData = new FormData(document.getElementById('scheduleForm'));
        const data = Object.fromEntries(formData.entries());

        // Convert datetime-local to ISO string
        data.scheduleTime = new Date(data.scheduleTime).toISOString();

        this.showLoading(true);

        try {
            const response = await fetch('/api/schedule', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.showToast('Post scheduled successfully!', 'success');
                document.getElementById('scheduleForm').reset();
                this.setDefaultDateTime();
                this.loadScheduledPosts();
            } else {
                this.showToast(result.message || 'Failed to schedule post', 'error');
            }
        } catch (error) {
            console.error('Error scheduling post:', error);
            this.showToast('Network error. Please try again.', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    scheduleGeneratedPost() {
        if (!this.generatedPost) {
            this.showToast('No generated post to schedule', 'warning');
            return;
        }

        // Switch to schedule tab and populate form
        this.switchTab('schedule');
        
        document.getElementById('scheduleTopic').value = this.generatedPost.topic;
        document.getElementById('schedulePlatform').value = this.generatedPost.platform;
        document.getElementById('scheduleTone').value = this.generatedPost.tone;
        document.getElementById('scheduleMaxLength').value = this.generatedPost.maxLength || 280;
        
        this.showToast('Form populated with generated post data', 'success');
    }

    async loadScheduledPosts() {
        const postsList = document.getElementById('postsList');
        postsList.innerHTML = '<div class="loading">Loading scheduled posts...</div>';

        try {
            const response = await fetch('/api/schedule');
            const data = await response.json();

            if (response.ok) {
                this.displayScheduledPosts(data.posts);
            } else {
                postsList.innerHTML = '<div class="loading">Failed to load posts</div>';
            }
        } catch (error) {
            console.error('Error loading scheduled posts:', error);
            postsList.innerHTML = '<div class="loading">Network error</div>';
        }
    }

    displayScheduledPosts(posts) {
        const postsList = document.getElementById('postsList');
        
        if (posts.length === 0) {
            postsList.innerHTML = '<div class="loading">No scheduled posts</div>';
            return;
        }

        postsList.innerHTML = posts.map(post => `
            <div class="post-item">
                <div class="post-info">
                    <h4>${post.topic}</h4>
                    <div class="post-meta">
                        <strong>Platform:</strong> ${post.platform} | 
                        <strong>Tone:</strong> ${post.tone} | 
                        <strong>Scheduled:</strong> ${new Date(post.scheduleTime).toLocaleString()}
                    </div>
                </div>
                <div class="post-actions">
                    <button class="btn btn-danger" onclick="app.cancelPost('${post.id}')">
                        <i class="fas fa-trash"></i> Cancel
                    </button>
                </div>
            </div>
        `).join('');
    }

    async cancelPost(postId) {
        if (!confirm('Are you sure you want to cancel this scheduled post?')) {
            return;
        }

        try {
            const response = await fetch(`/api/schedule/${postId}`, {
                method: 'DELETE'
            });

            const result = await response.json();

            if (response.ok) {
                this.showToast('Post cancelled successfully', 'success');
                this.loadScheduledPosts();
                this.loadSystemStatus(); // Update scheduled count
            } else {
                this.showToast(result.message || 'Failed to cancel post', 'error');
            }
        } catch (error) {
            console.error('Error cancelling post:', error);
            this.showToast('Network error. Please try again.', 'error');
        }
    }

    copyToClipboard() {
        const content = document.getElementById('postContent').textContent;
        navigator.clipboard.writeText(content).then(() => {
            this.showToast('Post copied to clipboard!', 'success');
        }).catch(() => {
            this.showToast('Failed to copy to clipboard', 'error');
        });
    }

    updateMaxLength(platform) {
        const maxLengthInput = document.getElementById('maxLength');
        const limits = {
            twitter: 280,
            linkedin: 3000,
            facebook: 63206
        };
        
        if (limits[platform]) {
            maxLengthInput.value = limits[platform];
        }
    }

    updateScheduleMaxLength(platform) {
        const maxLengthInput = document.getElementById('scheduleMaxLength');
        const limits = {
            twitter: 280,
            linkedin: 3000,
            facebook: 63206
        };
        
        if (limits[platform]) {
            maxLengthInput.value = limits[platform];
        }
    }

    setDefaultDateTime() {
        const now = new Date();
        now.setMinutes(now.getMinutes() + 30); // Default to 30 minutes from now
        
        const dateTimeInput = document.getElementById('scheduleTime');
        dateTimeInput.value = now.toISOString().slice(0, 16);
    }

    showLoading(show) {
        const overlay = document.getElementById('loadingOverlay');
        overlay.style.display = show ? 'flex' : 'none';
    }

    showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' ? 'check-circle' : 
                    type === 'error' ? 'exclamation-circle' : 'exclamation-triangle';
        
        toast.innerHTML = `
            <i class="fas fa-${icon}"></i>
            <span>${message}</span>
        `;
        
        container.appendChild(toast);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }

    // Trending Data Methods
    async loadTrendingData() {
        try {
            // Load trending hashtags
            const hashtagsResponse = await fetch('/api/trending/hashtags?limit=10');
            const hashtagsData = await hashtagsResponse.json();
            this.displayTrendingHashtags(hashtagsData.hashtags);

            // Load trending topics
            const topicsResponse = await fetch('/api/trending/topics?limit=10');
            const topicsData = await topicsResponse.json();
            this.displayTrendingTopics(topicsData.topics);

            // Load current news
            const newsResponse = await fetch('/api/trending/news?limit=5');
            const newsData = await newsResponse.json();
            this.displayCurrentNews(newsData.news);

        } catch (error) {
            console.error('Error loading trending data:', error);
            this.showToast('Failed to load trending data', 'error');
        }
    }

    displayTrendingHashtags(hashtags) {
        const container = document.getElementById('trendingHashtags');
        
        if (!hashtags || hashtags.length === 0) {
            container.innerHTML = '<div class="loading">No trending hashtags available</div>';
            return;
        }

        container.innerHTML = hashtags.map(hashtag => `
            <div class="trending-item">
                <div class="title">
                    <span class="hashtag">${hashtag.hashtag}</span>
                </div>
                <div class="meta">
                    <span class="volume">${hashtag.volume.toLocaleString()} posts</span>
                    <span class="category">${hashtag.category}</span>
                </div>
            </div>
        `).join('');
    }

    displayTrendingTopics(topics) {
        const container = document.getElementById('trendingTopics');
        
        if (!topics || topics.length === 0) {
            container.innerHTML = '<div class="loading">No trending topics available</div>';
            return;
        }

        container.innerHTML = topics.map(topic => `
            <div class="trending-item">
                <div class="title">${topic.title}</div>
                <div class="meta">
                    <span>r/${topic.subreddit}</span>
                    <span class="volume">${topic.score.toLocaleString()} upvotes</span>
                </div>
            </div>
        `).join('');
    }

    displayCurrentNews(news) {
        const container = document.getElementById('currentNews');
        
        if (!news || news.length === 0) {
            container.innerHTML = '<div class="loading">No current news available</div>';
            return;
        }

        container.innerHTML = news.map(article => `
            <div class="trending-item">
                <div class="title">${article.title}</div>
                <div class="meta">
                    <span>${article.source}</span>
                    <span class="category">${article.category}</span>
                </div>
            </div>
        `).join('');
    }

    async loadPlatformInsights(platform) {
        try {
            // Update active button
            document.querySelectorAll('.insight-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            document.querySelector(`[data-platform="${platform}"]`).classList.add('active');

            const response = await fetch(`/api/insights/${platform}`);
            const insights = await response.json();

            this.displayPlatformInsights(insights);

        } catch (error) {
            console.error(`Error loading ${platform} insights:`, error);
            this.showToast(`Failed to load ${platform} insights`, 'error');
        }
    }

    displayPlatformInsights(insights) {
        const container = document.getElementById('platformInsights');
        
        container.innerHTML = `
            <div class="insight-item">
                <div class="label">Best Posting Times</div>
                <div class="value">${insights.bestPostingTimes.join(', ')}</div>
            </div>
            <div class="insight-item">
                <div class="label">Optimal Length</div>
                <div class="value">${insights.optimalLength}</div>
            </div>
            <div class="insight-item">
                <div class="label">Engagement Tips</div>
                <div class="value">${insights.engagementTips.join(' • ')}</div>
            </div>
            <div class="insight-item">
                <div class="label">Content Types</div>
                <div class="value">${insights.contentTypes.join(', ')}</div>
            </div>
        `;
    }

    // Platform Management Methods
    async loadPlatformStatus() {
        try {
            const response = await fetch('/api/auth/status');
            const authStatus = await response.json();
            
            this.updatePlatformCards(authStatus);
        } catch (error) {
            console.error('Error loading platform status:', error);
            this.showToast('Failed to load platform status', 'error');
        }
    }

    updatePlatformCards(authStatus) {
        for (const [platform, status] of Object.entries(authStatus)) {
            this.updatePlatformCard(platform, status);
        }
    }

    updatePlatformCard(platform, status) {
        const card = document.getElementById(`${platform}-card`);
        const statusElement = document.getElementById(`${platform}-status`);
        const connectBtn = document.getElementById(`${platform}-connect`);
        const disconnectBtn = document.getElementById(`${platform}-disconnect`);
        const details = document.getElementById(`${platform}-details`);

        if (status.connected) {
            // Update status indicator
            const indicator = statusElement.querySelector('.status-indicator');
            const statusText = statusElement.querySelector('.status-text');
            
            indicator.className = 'status-indicator connected';
            statusText.textContent = 'Connected';

            // Update buttons
            connectBtn.style.display = 'none';
            disconnectBtn.style.display = 'inline-flex';

            // Show details
            details.style.display = 'block';
            
            // Update user info
            const userInfo = status.connection?.userInfo || {};
            const usernameField = document.getElementById(`${platform}-username`);
            const nameField = document.getElementById(`${platform}-name`);
            const connectedAtField = document.getElementById(`${platform}-connected-at`);

            if (usernameField) {
                usernameField.textContent = userInfo.username || userInfo.displayName || 'Unknown';
            }
            if (nameField) {
                nameField.textContent = userInfo.displayName || userInfo.name || 'Unknown';
            }
            if (connectedAtField) {
                const connectedAt = new Date(status.connection?.connectedAt || Date.now());
                connectedAtField.textContent = connectedAt.toLocaleDateString();
            }
        } else {
            // Update status indicator
            const indicator = statusElement.querySelector('.status-indicator');
            const statusText = statusElement.querySelector('.status-text');
            
            indicator.className = 'status-indicator disconnected';
            statusText.textContent = 'Not Connected';

            // Update buttons
            connectBtn.style.display = 'inline-flex';
            disconnectBtn.style.display = 'none';

            // Hide details
            details.style.display = 'none';
        }
    }

    async connectPlatform(platform) {
        try {
            const connectBtn = document.getElementById(`${platform}-connect`);
            const originalText = connectBtn.innerHTML;
            
            // Show loading state
            connectBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Connecting...';
            connectBtn.disabled = true;

            const response = await fetch(`/api/auth/connect/${platform}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            const result = await response.json();

            if (response.ok) {
                this.showToast(`Successfully connected to ${platform}`, 'success');
                await this.loadPlatformStatus(); // Refresh status
            } else {
                this.showToast(result.message || `Failed to connect to ${platform}`, 'error');
            }
        } catch (error) {
            console.error(`Error connecting to ${platform}:`, error);
            this.showToast(`Failed to connect to ${platform}`, 'error');
        } finally {
            // Reset button state
            const connectBtn = document.getElementById(`${platform}-connect`);
            connectBtn.innerHTML = '<i class="fas fa-link"></i> Connect';
            connectBtn.disabled = false;
        }
    }

    async disconnectPlatform(platform) {
        try {
            const disconnectBtn = document.getElementById(`${platform}-disconnect`);
            const originalText = disconnectBtn.innerHTML;
            
            // Show loading state
            disconnectBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Disconnecting...';
            disconnectBtn.disabled = true;

            const response = await fetch(`/api/auth/disconnect/${platform}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            const result = await response.json();

            if (response.ok) {
                this.showToast(`Successfully disconnected from ${platform}`, 'success');
                await this.loadPlatformStatus(); // Refresh status
            } else {
                this.showToast(result.message || `Failed to disconnect from ${platform}`, 'error');
            }
        } catch (error) {
            console.error(`Error disconnecting from ${platform}:`, error);
            this.showToast(`Failed to disconnect from ${platform}`, 'error');
        } finally {
            // Reset button state
            const disconnectBtn = document.getElementById(`${platform}-disconnect`);
            disconnectBtn.innerHTML = '<i class="fas fa-unlink"></i> Disconnect';
            disconnectBtn.disabled = false;
        }
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new SocialMediaApp();
});

// Auto-refresh status every 30 seconds
setInterval(() => {
    if (window.app) {
        window.app.loadSystemStatus();
    }
}, 30000);
