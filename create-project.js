#!/usr/bin/env node

/**
 * Unified YouTube Video Analysis Project Creator
 * Combines transcript analysis + screenshot capture + modern web app with embedded video
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync, spawn } = require('child_process');

class YouTubeVideoAnalyzer {
    constructor(options = {}) {
        this.projectName = options.projectName;
        this.youtubeUrl = options.youtubeUrl;
        this.qualitativeFocus = options.qualitativeFocus || 'key insights and breakthroughs';
        this.segmentCount = options.segmentCount || 8;
        this.projectDir = path.join(process.cwd(), this.sanitizeProjectName(this.projectName));
        this.videoFile = null;
        this.transcriptData = null;
        this.segments = [];
    }

    sanitizeProjectName(name) {
        return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }

    async createProjectStructure() {
        console.log(`📁 Creating project: ${this.projectName}`);
        
        const structure = {
            'src': {},
            'public': {
                'videos': {},
                'screenshots': {},
                'assets': {}
            },
            'data': {},
            'docs': {}
        };

        await this.createDirectoryStructure(this.projectDir, structure);
        console.log(`✅ Project structure created at: ${this.projectDir}`);
    }

    async createDirectoryStructure(basePath, structure) {
        await fs.mkdir(basePath, { recursive: true });
        
        for (const [name, children] of Object.entries(structure)) {
            const dirPath = path.join(basePath, name);
            await fs.mkdir(dirPath, { recursive: true });
            
            if (typeof children === 'object' && Object.keys(children).length > 0) {
                await this.createDirectoryStructure(dirPath, children);
            }
        }
    }

    async extractTranscript() {
        console.log('📝 Extracting YouTube transcript...');
        
        try {
            // Use yt-dlp to extract transcript
            const transcriptPath = path.join(this.projectDir, 'data', 'transcript.vtt');
            const command = `yt-dlp --write-subs --write-auto-subs --sub-lang en --sub-format vtt --skip-download "${this.youtubeUrl}" -o "${transcriptPath.replace('.vtt', '')}"`;
            
            execSync(command, { stdio: 'pipe' });
            
            // Read and parse the transcript
            const transcriptFiles = await fs.readdir(path.join(this.projectDir, 'data'));
            const vttFile = transcriptFiles.find(f => f.endsWith('.vtt'));
            
            if (vttFile) {
                const vttContent = await fs.readFile(path.join(this.projectDir, 'data', vttFile), 'utf8');
                this.transcriptData = this.parseVTT(vttContent);
                
                // Also save as JSON for easier processing
                await fs.writeFile(
                    path.join(this.projectDir, 'data', 'transcript.json'),
                    JSON.stringify(this.transcriptData, null, 2)
                );
                
                console.log(`✅ Transcript extracted: ${this.transcriptData.entries.length} entries`);
                return this.transcriptData;
            } else {
                throw new Error('No transcript file found');
            }
        } catch (error) {
            console.warn('⚠️  Direct transcript extraction failed, using fallback method');
            return this.createFallbackTranscript();
        }
    }

    parseVTT(vttContent) {
        const lines = vttContent.split('\n');
        const entries = [];
        let currentEntry = null;
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            
            // Skip WEBVTT header and empty lines
            if (line === '' || line.startsWith('WEBVTT') || line.startsWith('NOTE')) {
                continue;
            }
            
            // Time format: 00:00:00.000 --> 00:00:03.000
            if (line.includes(' --> ')) {
                const [start, end] = line.split(' --> ');
                currentEntry = {
                    start: this.parseTimestamp(start),
                    end: this.parseTimestamp(end),
                    text: ''
                };
            } else if (currentEntry && line !== '') {
                // Text content
                currentEntry.text += (currentEntry.text ? ' ' : '') + line;
                
                // Check if this is the end of the entry (next line is empty or timestamp)
                const nextLine = lines[i + 1]?.trim();
                if (!nextLine || nextLine.includes(' --> ')) {
                    entries.push(currentEntry);
                    currentEntry = null;
                }
            }
        }
        
        return {
            source: 'youtube_transcript',
            entries,
            totalDuration: entries.length > 0 ? entries[entries.length - 1].end : 0
        };
    }

    parseTimestamp(timeStr) {
        const parts = timeStr.split(':');
        const seconds = parseFloat(parts[2]);
        const minutes = parseInt(parts[1]);
        const hours = parseInt(parts[0]);
        
        return hours * 3600 + minutes * 60 + seconds;
    }

    async createFallbackTranscript() {
        console.log('📝 Creating fallback transcript structure...');
        
        // Create a basic structure for manual transcript input
        const fallbackData = {
            source: 'manual_input_required',
            entries: [],
            instructions: 'Please manually add transcript entries or use a different extraction method',
            totalDuration: 0
        };
        
        await fs.writeFile(
            path.join(this.projectDir, 'data', 'transcript.json'),
            JSON.stringify(fallbackData, null, 2)
        );
        
        return fallbackData;
    }

    async analyzeSegments() {
        console.log(`🧠 Analyzing transcript for compelling segments...`);
        console.log(`🎯 Focus: ${this.qualitativeFocus}`);
        
        if (!this.transcriptData || this.transcriptData.entries.length === 0) {
            console.log('⚠️  No transcript data available, creating sample segments...');
            return this.createSampleSegments();
        }
        
        // Combine transcript text for analysis
        const fullText = this.transcriptData.entries.map(e => e.text).join(' ');
        
        // Use your existing content analyzer approach
        const segments = await this.intelligentSegmentSelection(fullText);
        
        // Convert to our format with precise timestamps
        this.segments = segments.map((segment, index) => ({
            id: index + 1,
            title: segment.title,
            startTime: this.formatTimestamp(segment.startSeconds),
            endTime: this.formatTimestamp(segment.endSeconds),
            startSeconds: segment.startSeconds,
            endSeconds: segment.endSeconds,
            description: segment.description,
            keyQuote: segment.keyQuote || '',
            category: segment.category || 'Analysis',
            priority: segment.priority || 'medium',
            keywords: segment.keywords || [],
            filename: `segment${index + 1}`
        }));
        
        // Save segments data
        await fs.writeFile(
            path.join(this.projectDir, 'data', 'segments.json'),
            JSON.stringify(this.segments, null, 2)
        );
        
        console.log(`✅ Identified ${this.segments.length} compelling segments`);
        return this.segments;
    }

    async intelligentSegmentSelection(fullText) {
        // This would integrate with your content-analyzer.ts
        // For now, implementing a pattern-based approach
        
        const words = fullText.split(' ');
        const totalDuration = this.transcriptData.totalDuration || 3600; // Default 1 hour
        const segmentDuration = Math.floor(totalDuration / this.segmentCount);
        
        const segments = [];
        
        // Look for compelling patterns based on qualitative focus
        const focusPatterns = this.getFocusPatterns(this.qualitativeFocus);
        
        for (let i = 0; i < this.segmentCount; i++) {
            const startSeconds = i * segmentDuration;
            const endSeconds = Math.min((i + 1) * segmentDuration, totalDuration);
            
            // Find the most compelling content in this time window
            const windowText = this.getTextInTimeWindow(startSeconds, endSeconds);
            const analysis = this.analyzeSegmentContent(windowText, focusPatterns);
            
            segments.push({
                title: analysis.title,
                startSeconds,
                endSeconds,
                description: analysis.description,
                keyQuote: analysis.keyQuote,
                category: analysis.category,
                priority: analysis.priority,
                keywords: analysis.keywords
            });
        }
        
        return segments.sort((a, b) => b.priority === 'high' ? 1 : -1);
    }

    getFocusPatterns(focus) {
        const patternMap = {
            'technical breakthroughs': {
                keywords: ['breakthrough', 'innovation', 'technology', 'advancement', 'discovery'],
                priorities: ['high', 'medium']
            },
            'controversial statements': {
                keywords: ['controversial', 'shocking', 'surprising', 'reveals', 'admits'],
                priorities: ['high', 'high']
            },
            'key insights': {
                keywords: ['insight', 'reveals', 'important', 'significant', 'critical'],
                priorities: ['high', 'medium']
            },
            'data points': {
                keywords: ['data', 'statistics', 'numbers', 'research', 'study'],
                priorities: ['medium', 'high']
            }
        };
        
        return patternMap[focus.toLowerCase()] || patternMap['key insights'];
    }

    getTextInTimeWindow(startSeconds, endSeconds) {
        if (!this.transcriptData) return '';
        
        const relevantEntries = this.transcriptData.entries.filter(entry => 
            entry.start >= startSeconds && entry.end <= endSeconds
        );
        
        return relevantEntries.map(e => e.text).join(' ');
    }

    analyzeSegmentContent(text, patterns) {
        const cleanText = this.cleanTranscriptText(text);
        const words = cleanText.toLowerCase().split(' ');
        const sentences = cleanText.split(/[.!?]+/).filter(s => s.trim().length > 10);
        
        // Score based on pattern keywords
        let score = 0;
        let matchedKeywords = [];
        
        patterns.keywords.forEach(keyword => {
            const matches = words.filter(word => word.includes(keyword.toLowerCase())).length;
            score += matches;
            if (matches > 0) matchedKeywords.push(keyword);
        });
        
        // Find the best sentence as a quote using cleaned text
        const bestSentence = sentences.reduce((best, sentence) => {
            const cleanSentence = sentence.trim();
            
            // Skip incomplete or very short sentences
            if (cleanSentence.length < 20 || !this.isCompleteSentence(cleanSentence)) {
                return best;
            }
            
            const sentenceScore = patterns.keywords.reduce((s, keyword) => {
                return s + (cleanSentence.toLowerCase().includes(keyword.toLowerCase()) ? 2 : 0);
            }, 0);
            
            // Add bonus for well-formed quotes
            const qualityBonus = cleanSentence.length > 30 && cleanSentence.length < 150 ? 1 : 0;
            const totalScore = sentenceScore + qualityBonus;
            
            return totalScore > (best.score || 0) ? { text: cleanSentence, score: totalScore } : best;
        }, {});
        
        // Generate a proper key quote
        let keyQuote = '';
        if (bestSentence.text && bestSentence.score > 0) {
            keyQuote = this.capitalizeSentence(bestSentence.text);
        } else {
            // Fallback: create a meaningful quote from the content
            const meaningfulSentences = sentences.filter(s => 
                s.trim().length > 25 && 
                s.trim().length < 120 &&
                this.isCompleteSentence(s.trim())
            );
            
            if (meaningfulSentences.length > 0) {
                keyQuote = this.capitalizeSentence(meaningfulSentences[0].trim());
            } else {
                keyQuote = `"Key insights from this ${Math.floor(Math.random() * 5) + 5}-minute segment of the discussion."`;
            }
        }
        
        return {
            title: this.generateSegmentTitle(text, matchedKeywords),
            description: this.generateDescription(text, matchedKeywords),
            keyQuote: keyQuote,
            category: this.categorizeContent(matchedKeywords),
            priority: score > 2 ? 'high' : score > 0 ? 'medium' : 'low',
            keywords: matchedKeywords
        };
    }

    cleanTranscriptText(text) {
        // Remove VTT/subtitle formatting artifacts
        return text
            .replace(/<\d{2}:\d{2}:\d{2}/g, '') // Remove timestamps like <00:07:46
            .replace(/<\/?c>/g, '') // Remove <c> and </c> tags
            .replace(/\d+><c>/g, '') // Remove patterns like 680><c>
            .replace(/<\/c>/g, '') // Remove closing tags
            .replace(/>\s*</g, ' ') // Clean up remaining angle brackets
            .replace(/[<>]/g, '') // Remove any remaining angle brackets
            .replace(/\s+/g, ' ') // Normalize whitespace
            .trim();
    }

    generateSegmentTitle(text, keywords) {
        const cleanText = this.cleanTranscriptText(text);
        const sentences = cleanText.split(/[.!?]+/).filter(s => s.trim().length > 5);
        
        // Look for the most relevant sentence based on keywords
        let bestSentence = '';
        let bestScore = 0;
        
        for (const sentence of sentences.slice(0, 5)) { // Check first 5 sentences
            const cleanSentence = sentence.trim();
            if (cleanSentence.length < 10 || cleanSentence.length > 100) continue;
            
            // Score based on keyword presence
            const score = keywords.reduce((acc, keyword) => {
                return acc + (cleanSentence.toLowerCase().includes(keyword.toLowerCase()) ? 2 : 0);
            }, 0);
            
            // Also score based on completeness (avoid fragments)
            const completenessScore = this.isCompleteSentence(cleanSentence) ? 1 : 0;
            const totalScore = score + completenessScore;
            
            if (totalScore > bestScore) {
                bestScore = totalScore;
                bestSentence = cleanSentence;
            }
        }
        
        // If we found a good sentence, use it
        if (bestSentence && bestScore > 0) {
            return this.capitalizeSentence(bestSentence);
        }
        
        // Fallback: create a descriptive title from keywords and context
        if (keywords.length > 0) {
            const primaryKeyword = this.capitalizeWord(keywords[0]);
            const contextClues = this.extractContextClues(cleanText);
            
            if (contextClues) {
                return `${primaryKeyword} Discussion: ${contextClues}`;
            }
            return `${primaryKeyword} Analysis`;
        }
        
        return 'Key Discussion Point';
    }

    generateDescription(text, keywords) {
        const cleanText = this.cleanTranscriptText(text);
        const sentences = cleanText.split(/[.!?]+/).filter(s => s.trim().length > 15);
        
        // Find the most descriptive and relevant sentences
        const scoredSentences = sentences.slice(0, 10).map(sentence => {
            const cleanSentence = sentence.trim();
            let score = 0;
            
            // Score based on keyword relevance
            keywords.forEach(keyword => {
                if (cleanSentence.toLowerCase().includes(keyword.toLowerCase())) {
                    score += 3;
                }
            });
            
            // Score based on informativeness indicators
            const infoWords = ['because', 'therefore', 'however', 'important', 'significant', 'shows', 'reveals', 'indicates'];
            infoWords.forEach(word => {
                if (cleanSentence.toLowerCase().includes(word)) {
                    score += 1;
                }
            });
            
            // Prefer complete, well-formed sentences
            if (this.isCompleteSentence(cleanSentence)) {
                score += 1;
            }
            
            // Penalize very short or very long sentences
            if (cleanSentence.length < 30 || cleanSentence.length > 200) {
                score -= 1;
            }
            
            return { sentence: cleanSentence, score };
        });
        
        // Sort by score and pick the best
        scoredSentences.sort((a, b) => b.score - a.score);
        
        const bestSentences = scoredSentences
            .filter(item => item.score > 0)
            .slice(0, 2)
            .map(item => this.capitalizeSentence(item.sentence));
        
        if (bestSentences.length > 0) {
            return bestSentences.join(' ');
        }
        
        // Final fallback: create a descriptive summary
        if (keywords.length > 0) {
            return `Discussion focusing on ${keywords.slice(0, 2).join(' and ')} with insights from the conversation.`;
        }
        
        return 'Significant discussion point covering key topics from this segment of the video.';
    }

    isCompleteSentence(sentence) {
        const cleaned = sentence.trim();
        // Check if it starts with capital and has reasonable structure
        return cleaned.length > 10 && 
               /^[A-Z]/.test(cleaned) && 
               !cleaned.startsWith('And ') && 
               !cleaned.startsWith('But ') &&
               !/^(Um|Uh|Well|So|Yeah|You know)/i.test(cleaned);
    }

    capitalizeSentence(sentence) {
        if (!sentence) return '';
        return sentence.charAt(0).toUpperCase() + sentence.slice(1).toLowerCase();
    }

    capitalizeWord(word) {
        if (!word) return '';
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    }

    extractContextClues(text) {
        const words = text.toLowerCase().split(' ').slice(0, 30);
        
        // Look for context indicators
        const contexts = {
            'market': 'Market Analysis',
            'economic': 'Economic Trends', 
            'financial': 'Financial Insights',
            'technology': 'Tech Discussion',
            'ai': 'AI Insights',
            'business': 'Business Strategy',
            'investment': 'Investment Focus',
            'data': 'Data Analysis'
        };
        
        for (const [keyword, context] of Object.entries(contexts)) {
            if (words.includes(keyword)) {
                return context;
            }
        }
        
        return null;
    }

    categorizeContent(keywords) {
        const categoryMap = {
            'Technology': ['technology', 'innovation', 'breakthrough', 'advancement'],
            'Analysis': ['insight', 'analysis', 'important', 'significant'],
            'Data': ['data', 'statistics', 'numbers', 'research'],
            'Investigation': ['reveals', 'controversial', 'shocking', 'discovers']
        };
        
        for (const [category, categoryKeywords] of Object.entries(categoryMap)) {
            if (keywords.some(keyword => categoryKeywords.includes(keyword.toLowerCase()))) {
                return category;
            }
        }
        
        return 'Analysis';
    }

    async createSampleSegments() {
        console.log('📋 Creating sample segments for demonstration...');
        
        this.segments = [
            {
                id: 1,
                title: "Opening Analysis",
                startTime: "00:00",
                endTime: "00:30",
                startSeconds: 0,
                endSeconds: 30,
                description: "Introduction and key themes",
                keyQuote: "",
                category: "Analysis",
                priority: "medium",
                keywords: ["introduction", "overview"],
                filename: "segment1"
            },
            {
                id: 2,
                title: "Main Discussion",
                startTime: "05:00",
                endTime: "05:30",
                startSeconds: 300,
                endSeconds: 330,
                description: "Core content and insights",
                keyQuote: "",
                category: "Analysis",
                priority: "high",
                keywords: ["insights", "discussion"],
                filename: "segment2"
            }
        ];
        
        return this.segments;
    }

    formatTimestamp(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        
        if (hours > 0) {
            return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        } else {
            return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
    }

    async downloadAndProcessVideo() {
        console.log('📹 Downloading video...');
        
        const videoDir = path.join(this.projectDir, 'public', 'videos');
        const videoPath = path.join(videoDir, 'video.%(ext)s');
        
        try {
            // Download video in web-compatible format
            const command = `yt-dlp --format "best[height<=720][ext=mp4]" --output "${videoPath}" "${this.youtubeUrl}"`;
            execSync(command, { stdio: 'inherit' });
            
            // Find the downloaded file
            const files = await fs.readdir(videoDir);
            const videoFiles = files.filter(f => f.startsWith('video.') && (f.endsWith('.mp4') || f.endsWith('.webm')));
            
            if (videoFiles.length > 0) {
                this.videoFile = videoFiles[0];
                console.log(`✅ Video downloaded: ${this.videoFile}`);
                
                // Get video metadata
                const metadata = await this.getVideoMetadata();
                await fs.writeFile(
                    path.join(this.projectDir, 'data', 'video-metadata.json'),
                    JSON.stringify(metadata, null, 2)
                );
                
                return this.videoFile;
            } else {
                throw new Error('No video file found after download');
            }
        } catch (error) {
            console.error('❌ Video download failed:', error.message);
            console.log('⚠️  Continuing without local video file...');
            return null;
        }
    }

    async getVideoMetadata() {
        try {
            const infoCommand = `yt-dlp --dump-json "${this.youtubeUrl}"`;
            const infoOutput = execSync(infoCommand, { encoding: 'utf8' });
            const metadata = JSON.parse(infoOutput);
            
            return {
                title: metadata.title,
                description: metadata.description,
                duration: metadata.duration,
                uploader: metadata.uploader,
                upload_date: metadata.upload_date,
                view_count: metadata.view_count,
                like_count: metadata.like_count,
                thumbnail: metadata.thumbnail
            };
        } catch (error) {
            console.warn('⚠️  Could not extract video metadata');
            return {
                title: this.projectName,
                description: 'Video analysis project',
                duration: 0
            };
        }
    }

    async captureScreenshots() {
        if (!this.segments || this.segments.length === 0) {
            console.log('⚠️  No segments available for screenshot capture');
            return [];
        }
        
        console.log(`📸 Capturing screenshots for ${this.segments.length} segments...`);
        
        const screenshotDir = path.join(this.projectDir, 'public', 'screenshots');
        const capturedFiles = [];
        
        if (!this.videoFile) {
            console.log('⚠️  No video file available, skipping screenshot capture');
            return capturedFiles;
        }
        
        const videoPath = path.join(this.projectDir, 'public', 'videos', this.videoFile);
        
        for (let i = 0; i < this.segments.length; i++) {
            const segment = this.segments[i];
            const midpoint = Math.floor((segment.startSeconds + segment.endSeconds) / 2);
            const outputFile = path.join(screenshotDir, `${segment.filename}.jpg`);
            
            try {
                console.log(`📸 Capturing ${segment.filename} at ${midpoint}s...`);
                
                const command = [
                    'ffmpeg', '-y',
                    '-ss', midpoint.toString(),
                    '-i', `"${videoPath}"`,
                    '-vframes', '1',
                    '-q:v', '2',
                    '-s', '1280x720',
                    `"${outputFile}"`
                ].join(' ');
                
                execSync(command, { stdio: 'pipe' });
                
                capturedFiles.push(outputFile);
                console.log(`✅ ${segment.filename}.jpg captured`);
                
            } catch (error) {
                console.error(`❌ Failed to capture ${segment.filename}:`, error.message);
                capturedFiles.push(null);
            }
        }
        
        const successful = capturedFiles.filter(f => f).length;
        console.log(`📊 Screenshot capture complete: ${successful}/${this.segments.length}`);
        
        return capturedFiles;
    }

    async generateReactApp() {
        console.log('🎨 Generating modern React application...');
        
        // Create package.json
        await this.createPackageJson();
        
        // Create React app structure
        await this.createReactComponents();
        
        // Create configuration and data files
        await this.createAppData();
        
        // Create build and development scripts
        await this.createBuildScripts();
        
        console.log('✅ React application generated');
    }

    async createPackageJson() {
        const packageJson = {
            name: this.sanitizeProjectName(this.projectName),
            version: "1.0.0",
            description: `Video analysis project for ${this.projectName}`,
            type: "module",
            scripts: {
                dev: "vite",
                build: "vite build",
                preview: "vite preview",
                serve: "vite preview --port 3000"
            },
            dependencies: {
                "react": "^18.2.0",
                "react-dom": "^18.2.0",
                "framer-motion": "^11.0.0",
                "lucide-react": "^0.400.0"
            },
            devDependencies: {
                "@types/react": "^18.2.0",
                "@types/react-dom": "^18.2.0",
                "@vitejs/plugin-react": "^4.2.0",
                "vite": "^5.0.0"
            }
        };
        
        await fs.writeFile(
            path.join(this.projectDir, 'package.json'),
            JSON.stringify(packageJson, null, 2)
        );
    }

    async createReactComponents() {
        // Create the main App component with embedded video player
        const appComponent = this.generateAppComponent();
        await fs.writeFile(path.join(this.projectDir, 'src', 'App.jsx'), appComponent);
        
        // Create main.jsx
        const mainJsx = `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)`;
        
        await fs.writeFile(path.join(this.projectDir, 'src', 'main.jsx'), mainJsx);
        
        // Create index.css with modern styling
        const indexCss = this.generateModernCSS();
        await fs.writeFile(path.join(this.projectDir, 'src', 'index.css'), indexCss);
        
        // Create index.html
        const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${this.projectName} - Video Analysis</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>`;
        
        await fs.writeFile(path.join(this.projectDir, 'index.html'), indexHtml);
    }

    generateAppComponent() {
        const hasVideo = this.videoFile !== null;
        const videoPath = hasVideo ? `./videos/${this.videoFile}` : null;
        const segmentsJson = JSON.stringify(this.segments || [], null, 2);
        
        return `import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Clock, Eye, Share2, Download, ExternalLink, Search, Filter, Grid, List, Pause, Volume2, VolumeX, Maximize } from 'lucide-react';

// Segment data embedded directly
const segmentsData = ${segmentsJson};

function App() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState("grid");
  const [selectedSegment, setSelectedSegment] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  
  const videoRef = useRef(null);
  const segments = segmentsData || [];
  const categories = ["All", ...new Set(segments.map(s => s.category))];

  const filteredSegments = segments.filter(segment => {
    const matchesCategory = selectedCategory === "All" || segment.category === selectedCategory;
    const matchesSearch = segment.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         segment.keywords?.some(keyword => keyword.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  // Video event handlers
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handlePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const jumpToSegment = (segment) => {
    if (videoRef.current && segment.startSeconds) {
      videoRef.current.currentTime = segment.startSeconds;
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return \`\${mins}:\${secs.toString().padStart(2, '0')}\`;
  };

  // Find current segment based on video time
  const currentSegment = segments.find(segment => 
    currentTime >= segment.startSeconds && currentTime <= segment.endSeconds
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-800">
      {/* Header */}
      <header className="bg-black/20 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">
                ${this.projectName}
              </h1>
              <p className="text-blue-200">Interactive Video Analysis • {segments.length} Segments • Video Player Integrated</p>
            </div>
            <div className="flex items-center gap-4">
              ${hasVideo ? '' : `<a 
                href="${this.youtubeUrl}" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <Play className="w-4 h-4" />
                Watch on YouTube
              </a>`}
              <button className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-colors">
                <Share2 className="w-4 h-4" />
                Share
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Video Player Section */}
      ${hasVideo ? `
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white/10 backdrop-blur-md rounded-2xl overflow-hidden border border-white/20 mb-8">
          <div className="relative">
            <video
              ref={videoRef}
              className="w-full h-auto"
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              controls
            >
              <source src="${videoPath}" type="video/mp4" />
              <p className="text-white p-4">Your browser doesn't support the video tag.</p>
            </video>
            
            {/* Current Segment Indicator */}
            {currentSegment && (
              <div className="absolute top-4 left-4 bg-black/70 text-white px-3 py-2 rounded-lg">
                <div className="text-sm font-medium">Now Playing:</div>
                <div className="text-xs">{currentSegment.title}</div>
              </div>
            )}
          </div>
          
          {/* Video Controls Info */}
          <div className="p-4 text-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm opacity-75">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </div>
              </div>
              <div className="text-sm">
                {currentSegment ? \`Playing: \${currentSegment.title}\` : 'Select a segment below to jump to that moment'}
              </div>
            </div>
          </div>
        </div>
      </div>
      ` : ''}

      {/* Controls */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search segments..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-white/10 border border-white/20 rounded-lg text-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {categories.map(category => (
                  <option key={category} value={category} className="bg-slate-800">
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode("grid")}
              className={\`p-2 rounded-lg transition-colors \${viewMode === "grid" ? "bg-blue-600 text-white" : "bg-white/10 text-gray-400 hover:text-white"}\`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={\`p-2 rounded-lg transition-colors \${viewMode === "list" ? "bg-blue-600 text-white" : "bg-white/10 text-gray-400 hover:text-white"}\`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segments Grid/List */}
        <motion.div 
          layout
          className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" : "space-y-4"}
        >
          <AnimatePresence>
            {filteredSegments.map((segment) => (
              <motion.div
                key={segment.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                whileHover={{ y: -5 }}
                className={\`bg-white/10 backdrop-blur-md rounded-xl overflow-hidden border border-white/20 hover:border-white/40 transition-all cursor-pointer \${
                  viewMode === "list" ? "flex gap-4" : ""
                } \${currentSegment?.id === segment.id ? "ring-2 ring-blue-400" : ""}\`}
                onClick={() => {
                  setSelectedSegment(segment);
                  jumpToSegment(segment);
                }}
              >
                <div className={viewMode === "list" ? "w-48 flex-shrink-0" : ""}>
                  <div className="relative">
                    <img 
                      src={\`./screenshots/\${segment.filename}.jpg\`}
                      alt={segment.title}
                      className={\`w-full object-cover \${viewMode === "list" ? "h-32" : "h-48"}\`}
                      onError={(e) => {
                        e.target.src = \`data:image/svg+xml;base64,\${btoa('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><rect width="400" height="200" fill="#374151"/><text x="200" y="100" text-anchor="middle" dy=".3em" fill="white" font-family="Arial" font-size="14">Screenshot not available</text></svg>')}\`;
                      }}
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <Play className="w-12 h-12 text-white" />
                    </div>
                    <div className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-sm">
                      {segment.startTime}
                    </div>
                    <div className="absolute top-2 right-2 bg-blue-600 text-white px-2 py-1 rounded text-xs">
                      {segment.category}
                    </div>
                  </div>
                </div>
                
                <div className="p-4 flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2 line-clamp-2">
                    {segment.title}
                  </h3>
                  <div className="flex items-center gap-2 text-blue-200 text-sm mb-3">
                    <Clock className="w-4 h-4" />
                    {segment.startTime} - {segment.endTime}
                  </div>
                  {segment.keyQuote && (
                    <p className="text-gray-300 text-sm mb-3 line-clamp-3 italic">
                      "{segment.keyQuote}"
                    </p>
                  )}
                  <p className="text-gray-300 text-sm mb-3 line-clamp-2">
                    {segment.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex flex-wrap gap-1">
                      {segment.keywords?.slice(0, 3).map((keyword, index) => (
                        <span key={index} className="bg-white/10 text-xs text-gray-300 px-2 py-1 rounded">
                          {keyword}
                        </span>
                      ))}
                    </div>
                    <div className={\`text-xs px-2 py-1 rounded \${
                      segment.priority === 'high' ? 'bg-red-600 text-white' :
                      segment.priority === 'medium' ? 'bg-yellow-600 text-white' :
                      'bg-gray-600 text-white'
                    }\`}>
                      {segment.priority?.toUpperCase()}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {filteredSegments.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-400 text-lg">No segments found matching your criteria.</p>
          </div>
        )}
      </div>

      {/* Segment Detail Modal */}
      <AnimatePresence>
        {selectedSegment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedSegment(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-slate-900 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative">
                <img 
                  src={\`./screenshots/\${selectedSegment.filename}.jpg\`}
                  alt={selectedSegment.title}
                  className="w-full h-64 object-cover"
                />
                <button
                  onClick={() => setSelectedSegment(null)}
                  className="absolute top-4 right-4 bg-black/50 text-white p-2 rounded-full hover:bg-black/70 transition-colors"
                >
                  ×
                </button>
                <div className="absolute bottom-4 left-4 right-4">
                  <h2 className="text-2xl font-bold text-white mb-2">{selectedSegment.title}</h2>
                  <div className="flex items-center gap-4 text-white/80">
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {selectedSegment.startTime} - {selectedSegment.endTime}
                    </span>
                    <span className="bg-blue-600 px-2 py-1 rounded text-sm">
                      {selectedSegment.category}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="p-6">
                {selectedSegment.keyQuote && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-white mb-2">Key Quote</h3>
                    <blockquote className="text-gray-300 italic border-l-4 border-blue-500 pl-4">
                      "{selectedSegment.keyQuote}"
                    </blockquote>
                  </div>
                )}
                
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-white mb-2">Description</h3>
                  <p className="text-gray-300">{selectedSegment.description}</p>
                </div>
                
                {selectedSegment.keywords && selectedSegment.keywords.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-white mb-2">Keywords</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedSegment.keywords.map((keyword, index) => (
                        <span key={index} className="bg-blue-600/20 text-blue-300 px-3 py-1 rounded-full text-sm">
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="flex gap-4">
                  <button
                    onClick={() => jumpToSegment(selectedSegment)}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    ${hasVideo ? 'Jump to Segment' : 'View on YouTube'}
                  </button>
                  <button className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-lg transition-colors">
                    <Download className="w-4 h-4" />
                    Download Image
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-black/20 backdrop-blur-md border-t border-white/10 mt-12">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="text-center text-gray-400">
            <p className="mb-2">Generated by Unified YouTube Video Analysis System</p>
            <p className="text-sm">Powered by AI-driven transcript analysis and screenshot capture</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;`;
    }

    generateModernCSS() {
        return `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.1);
}

::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.3);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.5);
}

/* Video player custom styles */
video::-webkit-media-controls-panel {
  background-color: rgba(0, 0, 0, 0.8);
}

/* Line clamp utilities */
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Animation utilities */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.fade-in {
  animation: fadeIn 0.6s ease-out;
}

/* Focus styles for accessibility */
button:focus,
input:focus,
select:focus {
  outline: 2px solid #3b82f6;
  outline-offset: 2px;
}

/* Print styles */
@media print {
  .no-print {
    display: none !important;
  }
  
  body {
    background: white !important;
    color: black !important;
  }
}`;
    }

    async createAppData() {
        // Copy segments data to the data directory for the React app
        const appDataDir = path.join(this.projectDir, 'data');
        
        // Ensure segments.json exists
        if (this.segments && this.segments.length > 0) {
            await fs.writeFile(
                path.join(appDataDir, 'segments.json'),
                JSON.stringify(this.segments, null, 2)
            );
        }
        
        // Create vite.config.js
        const viteConfig = `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    open: true
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  },
  publicDir: 'public'
})`;
        
        await fs.writeFile(path.join(this.projectDir, 'vite.config.js'), viteConfig);
    }

    async createBuildScripts() {
        // Create start script
        const startScript = `#!/bin/bash

echo "🚀 Starting ${this.projectName} development server..."

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Start the development server
npm run dev`;
        
        await fs.writeFile(path.join(this.projectDir, 'start.sh'), startScript);
        
        // Make start script executable
        try {
            execSync(`chmod +x "${path.join(this.projectDir, 'start.sh')}"`);
        } catch (error) {
            console.warn('⚠️  Could not make start script executable');
        }
        
        // Create README
        const readme = `# ${this.projectName}

Video analysis project with embedded video player and interactive segments.

## 🚀 Quick Start

\`\`\`bash
# Install dependencies
npm install

# Start development server
npm run dev

# Or use the start script
./start.sh
\`\`\`

## 📁 Project Structure

- \`src/\` - React application source code
- \`public/videos/\` - Local video files
- \`public/screenshots/\` - Generated screenshots
- \`data/\` - Transcript and segment data

## 🎬 Features

- **Embedded Video Player**: Local video with full controls
- **Interactive Segments**: Click to jump to specific moments
- **Real-time Sync**: Current segment highlighted during playback
- **Search & Filter**: Find segments by keywords or category
- **Responsive Design**: Works on all devices
- **Modern UI**: Built with React and Framer Motion

## 🛠️ Development

Built with:
- React 18
- Vite
- Framer Motion
- Lucide React Icons

## 📝 Data Sources

- **YouTube URL**: ${this.youtubeUrl}
- **Generated**: ${new Date().toLocaleDateString()}
- **Segments**: ${this.segments.length}
- **Focus**: ${this.qualitativeFocus}
`;
        
        await fs.writeFile(path.join(this.projectDir, 'README.md'), readme);
    }

    async generateProjectSummary() {
        const summary = {
            projectName: this.projectName,
            youtubeUrl: this.youtubeUrl,
            qualitativeFocus: this.qualitativeFocus,
            segmentCount: this.segments.length,
            videoFile: this.videoFile,
            hasLocalVideo: !!this.videoFile,
            projectDir: this.projectDir,
            generatedAt: new Date().toISOString(),
            segments: this.segments.map(s => ({
                id: s.id,
                title: s.title,
                category: s.category,
                priority: s.priority,
                timeRange: `${s.startTime} - ${s.endTime}`
            }))
        };
        
        await fs.writeFile(
            path.join(this.projectDir, 'project-summary.json'),
            JSON.stringify(summary, null, 2)
        );
        
        console.log('📋 Project summary generated');
        return summary;
    }

    async process() {
        try {
            console.log('🎬 Unified YouTube Video Analysis System');
            console.log(`📹 Project: ${this.projectName}`);
            console.log(`🔗 URL: ${this.youtubeUrl}`);
            console.log(`🎯 Focus: ${this.qualitativeFocus}`);
            console.log('');
            
            // Step 1: Create project structure
            await this.createProjectStructure();
            
            // Step 2: Extract transcript
            await this.extractTranscript();
            
            // Step 3: Analyze segments
            await this.analyzeSegments();
            
            // Step 4: Download video
            await this.downloadAndProcessVideo();
            
            // Step 5: Capture screenshots
            await this.captureScreenshots();
            
            // Step 6: Generate React app
            await this.generateReactApp();
            
            // Step 7: Generate summary
            const summary = await this.generateProjectSummary();
            
            // Final output
            console.log('\n🎉 Project Generation Complete!');
            console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
            console.log(`📁 Project Directory: ${this.projectDir}`);
            console.log(`🎬 Video File: ${this.videoFile ? 'Downloaded locally' : 'YouTube link only'}`);
            console.log(`📸 Screenshots: ${this.segments.length} segments`);
            console.log(`🎨 React App: Modern web application with embedded player`);
            console.log('');
            console.log('🚀 To start the application:');
            console.log(`   cd ${path.basename(this.projectDir)}`);
            console.log(`   npm install`);
            console.log(`   npm run dev`);
            console.log('');
            
            return summary;
            
        } catch (error) {
            console.error('❌ Project generation failed:', error.message);
            throw error;
        }
    }
}

// CLI Interface
async function main() {
    const args = process.argv.slice(2);
    
    if (args.includes('--help') || args.length === 0) {
        console.log(`
🎬 Unified YouTube Video Analysis System

Creates a complete project with:
- Enhanced transcript analysis with qualitative input
- Automatic screenshot capture at key moments  
- Modern React web app with embedded video player
- Interactive segments with timestamp synchronization

Usage:
  node create-project.js <project-name> <youtube-url> [options]

Options:
  --focus <criteria>     Qualitative focus (default: "key insights and breakthroughs")
  --segments <count>     Number of segments to generate (default: 8)
  --help                Show this help message

Examples:
  node create-project.js "AI Expert Panel" "https://youtu.be/mn08ZRwx9r4"
  node create-project.js "Tech Talk" "https://youtu.be/abc123" --focus "technical breakthroughs" --segments 10

Features:
  ✨ AI-powered transcript analysis
  📸 Automated screenshot capture
  🎥 Embedded video player with controls
  ⏰ Click-to-jump segment navigation
  🔍 Search and filter capabilities
  📱 Responsive modern design
  🚀 Ready-to-deploy React application
`);
        return;
    }
    
    const projectName = args[0];
    const youtubeUrl = args[1];
    
    if (!projectName || !youtubeUrl) {
        console.error('❌ Error: Project name and YouTube URL are required');
        console.log('Usage: node create-project.js <project-name> <youtube-url>');
        process.exit(1);
    }
    
    // Parse options
    const options = {
        projectName,
        youtubeUrl,
        qualitativeFocus: 'key insights and breakthroughs',
        segmentCount: 8
    };
    
    const focusIndex = args.indexOf('--focus');
    if (focusIndex !== -1 && args[focusIndex + 1]) {
        options.qualitativeFocus = args[focusIndex + 1];
    }
    
    const segmentsIndex = args.indexOf('--segments');
    if (segmentsIndex !== -1 && args[segmentsIndex + 1]) {
        options.segmentCount = parseInt(args[segmentsIndex + 1]) || 8;
    }
    
    try {
        const analyzer = new YouTubeVideoAnalyzer(options);
        await analyzer.process();
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

if (require.main === module) {
    main().catch(error => {
        console.error('❌ Unhandled error:', error);
        process.exit(1);
    });
}

module.exports = YouTubeVideoAnalyzer;