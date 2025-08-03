#!/usr/bin/env node

/**
 * Enhanced segment regeneration using clean transcript data
 */

const fs = require('fs').promises;
const path = require('path');

class SmartSegmentRegenerator {
    constructor() {
        this.cleanTranscriptText = this.cleanTranscriptText.bind(this);
    }

    cleanTranscriptText(text) {
        // Remove VTT/subtitle formatting artifacts
        return text
            .replace(/<\d{2}:\d{2}:\d{2}[\d.]*>/g, '') // Remove timestamps like <00:07:46.680>
            .replace(/<\/?c>/g, '') // Remove <c> and </c> tags
            .replace(/\d+><c>/g, '') // Remove patterns like 680><c>
            .replace(/<\/c>/g, '') // Remove closing tags
            .replace(/>\s*</g, ' ') // Clean up remaining angle brackets
            .replace(/[<>]/g, '') // Remove any remaining angle brackets
            .replace(/&gt;&gt;/g, '') // Remove HTML entities
            .replace(/&lt;&lt;/g, '') // Remove HTML entities
            .replace(/&amp;/g, '&') // Fix ampersands
            .replace(/\s+/g, ' ') // Normalize whitespace
            .trim();
    }

    extractCleanTranscriptText(transcriptData) {
        // Find entries with clean text (no VTT artifacts)
        const cleanEntries = transcriptData.entries.filter(entry => {
            const text = entry.text;
            // Prefer entries without VTT markup
            return !text.includes('<') && !text.includes('>') && text.length > 10;
        });

        // If we don't have enough clean entries, use all and clean them
        if (cleanEntries.length < transcriptData.entries.length * 0.3) {
            return transcriptData.entries.map(entry => ({
                ...entry,
                text: this.cleanTranscriptText(entry.text)
            }));
        }

        return cleanEntries;
    }

    getTranscriptSegment(transcriptEntries, startSeconds, endSeconds) {
        const relevantEntries = transcriptEntries.filter(entry => 
            entry.start >= startSeconds && entry.end <= endSeconds
        );

        return relevantEntries.map(entry => entry.text).join(' ');
    }

    generateTitle(text, keywords) {
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
        
        // Look for compelling opening statements
        const goodOpenings = sentences.filter(sentence => {
            const clean = sentence.trim();
            return clean.length >= 15 && 
                   clean.length <= 80 &&
                   !clean.match(/^(Um|Uh|Well|So|Yeah|And|But|You know)/i) &&
                   (keywords.some(k => clean.toLowerCase().includes(k.toLowerCase())) || 
                    clean.match(/^(Today|This|The|We|I think|It's|That's|Here's)/i));
        });

        if (goodOpenings.length > 0) {
            return this.capitalizeFirst(goodOpenings[0].trim());
        }

        // Look for any decent sentence
        const decentSentences = sentences.filter(s => {
            const clean = s.trim();
            return clean.length >= 10 && clean.length <= 100 && 
                   !clean.match(/^(Um|Uh|Well|So|Yeah)/i);
        });

        if (decentSentences.length > 0) {
            return this.capitalizeFirst(decentSentences[0].trim());
        }

        // Fallback to keyword-based title
        if (keywords.length > 0) {
            return `${this.capitalizeFirst(keywords[0])} Discussion`;
        }

        return 'Key Discussion Point';
    }

    generateDescription(text, keywords) {
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
        
        // Score sentences based on informativeness
        const scoredSentences = sentences.map(sentence => {
            const clean = sentence.trim();
            let score = 0;
            
            // Keyword relevance
            keywords.forEach(keyword => {
                if (clean.toLowerCase().includes(keyword.toLowerCase())) {
                    score += 3;
                }
            });
            
            // Information indicators
            const infoWords = ['because', 'therefore', 'however', 'important', 'significant', 
                             'shows', 'reveals', 'indicates', 'explains', 'means', 'suggests'];
            infoWords.forEach(word => {
                if (clean.toLowerCase().includes(word)) {
                    score += 2;
                }
            });
            
            // Question indicators (good for engagement)
            if (clean.includes('?')) score += 1;
            
            // Numbers and data (usually informative)
            if (clean.match(/\$[\d,]+|\d+%|\d+ billion|\d+ million/)) score += 2;
            
            // Avoid poor quality
            if (clean.match(/^(Um|Uh|Well|So|Yeah)/i)) score -= 2;
            if (clean.length < 30 || clean.length > 200) score -= 1;
            
            return { sentence: clean, score };
        });

        // Get best sentences
        const goodSentences = scoredSentences
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 2)
            .map(item => this.capitalizeFirst(item.sentence));

        if (goodSentences.length > 0) {
            return goodSentences.join(' ');
        }

        // Fallback: intelligent summary
        const topics = this.extractTopics(text);
        if (topics.length > 0) {
            return `Discussion covering ${topics.slice(0, 2).join(' and ')} with key insights and analysis.`;
        }

        return 'Important discussion segment with valuable insights from the conversation.';
    }

    generateKeyQuote(text, keywords) {
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 15);
        
        // Look for quotable statements
        const quotes = sentences.map(sentence => {
            const clean = sentence.trim();
            let score = 0;
            
            // Keyword relevance
            keywords.forEach(keyword => {
                if (clean.toLowerCase().includes(keyword.toLowerCase())) {
                    score += 3;
                }
            });
            
            // Quotable qualities
            const quotableWords = ['believe', 'think', 'important', 'key', 'crucial', 
                                 'significant', 'shows', 'proves', 'means'];
            quotableWords.forEach(word => {
                if (clean.toLowerCase().includes(word)) {
                    score += 2;
                }
            });
            
            // Good quote length
            if (clean.length >= 30 && clean.length <= 120) score += 2;
            
            // Avoid poor quality
            if (clean.match(/^(Um|Uh|Well|So|Yeah)/i)) score -= 3;
            
            return { quote: clean, score };
        });

        const bestQuote = quotes
            .filter(item => item.score > 1)
            .sort((a, b) => b.score - a.score)[0];

        if (bestQuote) {
            return `"${this.capitalizeFirst(bestQuote.quote)}"`;
        }

        // Fallback to a compelling statement
        return `"Key insights and analysis from this segment of the discussion."`;
    }

    extractTopics(text) {
        const words = text.toLowerCase().split(/\W+/);
        const topicWords = {
            'market': 'market trends',
            'economic': 'economic analysis',
            'financial': 'financial insights',
            'technology': 'technology discussion',
            'ai': 'AI developments',
            'business': 'business strategy',
            'investment': 'investment analysis',
            'data': 'data insights',
            'growth': 'growth analysis',
            'revenue': 'revenue discussion',
            'strategy': 'strategic planning'
        };

        return Object.entries(topicWords)
            .filter(([word]) => words.includes(word))
            .map(([, topic]) => topic);
    }

    capitalizeFirst(text) {
        if (!text) return '';
        return text.charAt(0).toUpperCase() + text.slice(1);
    }

    inferKeywords(text) {
        const words = text.toLowerCase().split(/\W+/);
        const keywordCandidates = ['important', 'significant', 'key', 'crucial', 'major', 
                                  'critical', 'essential', 'valuable', 'insight', 'analysis',
                                  'market', 'economic', 'financial', 'technology', 'business'];
        
        return keywordCandidates.filter(keyword => 
            words.includes(keyword) || 
            words.some(word => word.includes(keyword))
        );
    }

    async regenerateSegments(projectDir) {
        console.log(`🔄 Regenerating segments for: ${projectDir}`);

        try {
            // Load transcript data
            const transcriptPath = path.join(projectDir, 'data', 'transcript.json');
            const transcriptData = JSON.parse(await fs.readFile(transcriptPath, 'utf8'));
            
            // Load existing segments for timing data
            const segmentsPath = path.join(projectDir, 'data', 'segments.json');
            const existingSegments = JSON.parse(await fs.readFile(segmentsPath, 'utf8'));

            // Extract clean transcript entries
            const cleanEntries = this.extractCleanTranscriptText(transcriptData);
            console.log(`📝 Using ${cleanEntries.length} clean transcript entries`);

            // Regenerate each segment
            const newSegments = existingSegments.map(segment => {
                console.log(`  🎯 Regenerating segment ${segment.id}`);
                
                // Get actual transcript content for this time window
                const transcriptText = this.getTranscriptSegment(
                    cleanEntries, 
                    segment.startSeconds, 
                    segment.endSeconds
                );

                // If no transcript text, fallback to existing
                const sourceText = transcriptText || segment.description || segment.title;
                
                // Infer or use existing keywords
                const keywords = segment.keywords?.length > 0 ? 
                    segment.keywords : this.inferKeywords(sourceText);

                return {
                    ...segment,
                    title: this.generateTitle(sourceText, keywords),
                    description: this.generateDescription(sourceText, keywords),
                    keyQuote: this.generateKeyQuote(sourceText, keywords),
                    keywords: keywords.length > 0 ? keywords : ['discussion']
                };
            });

            // Create backup
            const backupPath = segmentsPath + '.backup-' + Date.now();
            await fs.copyFile(segmentsPath, backupPath);

            // Save new segments
            await fs.writeFile(segmentsPath, JSON.stringify(newSegments, null, 2));
            
            // Update App.jsx
            await this.updateAppComponent(projectDir, newSegments);

            console.log(`✅ Regenerated ${newSegments.length} segments successfully`);
            return newSegments;

        } catch (error) {
            console.error(`❌ Error regenerating segments: ${error.message}`);
            throw error;
        }
    }

    async updateAppComponent(projectDir, segments) {
        const appPath = path.join(projectDir, 'src', 'App.jsx');
        
        try {
            let appContent = await fs.readFile(appPath, 'utf8');
            
            // Replace the embedded segments data
            const segmentsDataRegex = /const segmentsData = \[[\s\S]*?\];/;
            const newSegmentsData = `const segmentsData = ${JSON.stringify(segments, null, 2)};`;
            
            appContent = appContent.replace(segmentsDataRegex, newSegmentsData);
            
            await fs.writeFile(appPath, appContent);
            console.log(`✅ Updated App.jsx with regenerated segments`);
            
        } catch (error) {
            console.error(`❌ Error updating App component: ${error.message}`);
        }
    }

    async regenerateAllProjects() {
        const projectDirs = [
            'august-1-all-in-pocast',
            'market-update-august-1'
        ];
        
        for (const projectName of projectDirs) {
            const projectPath = path.join(process.cwd(), projectName);
            
            try {
                await fs.access(projectPath);
                await this.regenerateSegments(projectPath);
            } catch (error) {
                console.warn(`⚠️  Skipping ${projectName}: ${error.message}`);
            }
        }
    }
}

// CLI interface
async function main() {
    const regenerator = new SmartSegmentRegenerator();
    
    const args = process.argv.slice(2);
    
    if (args.length === 0) {
        console.log('🚀 Regenerating all projects with smart analysis...');
        await regenerator.regenerateAllProjects();
    } else {
        // Regenerate specific project
        const projectDir = args[0];
        await regenerator.regenerateSegments(projectDir);
    }
    
    console.log('🎉 Smart segment regeneration complete!');
}

if (require.main === module) {
    main().catch(console.error);
}

module.exports = SmartSegmentRegenerator;