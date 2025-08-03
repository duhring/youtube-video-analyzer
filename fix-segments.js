#!/usr/bin/env node

/**
 * Utility to fix existing segment data by applying improved summarization
 */

const fs = require('fs').promises;
const path = require('path');

class SegmentCleaner {
    constructor() {
        // Import the cleaning functions from create-project.js
        this.cleanTranscriptText = this.cleanTranscriptText.bind(this);
        this.generateSegmentTitle = this.generateSegmentTitle.bind(this);
        this.generateDescription = this.generateDescription.bind(this);
        this.isCompleteSentence = this.isCompleteSentence.bind(this);
        this.capitalizeSentence = this.capitalizeSentence.bind(this);
        this.capitalizeWord = this.capitalizeWord.bind(this);
        this.extractContextClues = this.extractContextClues.bind(this);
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

    generateKeyQuote(text, keywords) {
        const cleanText = this.cleanTranscriptText(text);
        const sentences = cleanText.split(/[.!?]+/).filter(s => s.trim().length > 10);
        
        // Find the best sentence as a quote using cleaned text
        const bestSentence = sentences.reduce((best, sentence) => {
            const cleanSentence = sentence.trim();
            
            // Skip incomplete or very short sentences
            if (cleanSentence.length < 20 || !this.isCompleteSentence(cleanSentence)) {
                return best;
            }
            
            const sentenceScore = keywords.reduce((s, keyword) => {
                return s + (cleanSentence.toLowerCase().includes(keyword.toLowerCase()) ? 2 : 0);
            }, 0);
            
            // Add bonus for well-formed quotes
            const qualityBonus = cleanSentence.length > 30 && cleanSentence.length < 150 ? 1 : 0;
            const totalScore = sentenceScore + qualityBonus;
            
            return totalScore > (best.score || 0) ? { text: cleanSentence, score: totalScore } : best;
        }, {});
        
        // Generate a proper key quote
        if (bestSentence.text && bestSentence.score > 0) {
            return this.capitalizeSentence(bestSentence.text);
        } else {
            // Fallback: create a meaningful quote from the content
            const meaningfulSentences = sentences.filter(s => 
                s.trim().length > 25 && 
                s.trim().length < 120 &&
                this.isCompleteSentence(s.trim())
            );
            
            if (meaningfulSentences.length > 0) {
                return this.capitalizeSentence(meaningfulSentences[0].trim());
            } else {
                return `"Key insights from this segment of the discussion."`;
            }
        }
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

    async fixSegmentFile(segmentFilePath) {
        console.log(`🔧 Fixing segments in: ${segmentFilePath}`);
        
        try {
            // Read the existing segments
            const segmentsData = JSON.parse(await fs.readFile(segmentFilePath, 'utf8'));
            
            // Get transcript data if available
            const projectDir = path.dirname(path.dirname(segmentFilePath));
            let transcriptText = '';
            
            try {
                const transcriptPath = path.join(projectDir, 'data', 'transcript.json');
                const transcriptData = JSON.parse(await fs.readFile(transcriptPath, 'utf8'));
                transcriptText = transcriptData.entries?.map(e => e.text).join(' ') || '';
            } catch (e) {
                console.warn('No transcript data found, using segment data for context');
            }
            
            // Fix each segment
            const fixedSegments = segmentsData.map(segment => {
                console.log(`  📝 Fixing segment ${segment.id}: "${segment.title}"`);
                
                // Use original description/title as source text for cleaning
                const sourceText = segment.description || segment.keyQuote || segment.title;
                const keywords = segment.keywords || ['important'];
                
                return {
                    ...segment,
                    title: this.generateSegmentTitle(sourceText, keywords),
                    description: this.generateDescription(sourceText, keywords),
                    keyQuote: this.generateKeyQuote(sourceText, keywords)
                };
            });
            
            // Create backup
            const backupPath = segmentFilePath + '.backup';
            await fs.copyFile(segmentFilePath, backupPath);
            console.log(`📁 Backup created: ${backupPath}`);
            
            // Write fixed segments
            await fs.writeFile(segmentFilePath, JSON.stringify(fixedSegments, null, 2));
            console.log(`✅ Fixed ${fixedSegments.length} segments`);
            
            return fixedSegments;
            
        } catch (error) {
            console.error(`❌ Error fixing segments: ${error.message}`);
            throw error;
        }
    }

    async fixAllProjects() {
        const projectDirs = [
            'august-1-all-in-pocast',
            'market-update-august-1'
        ];
        
        for (const projectDir of projectDirs) {
            const segmentPath = path.join(process.cwd(), projectDir, 'data', 'segments.json');
            
            try {
                await fs.access(segmentPath);
                await this.fixSegmentFile(segmentPath);
                
                // Also update the embedded data in App.jsx
                await this.updateAppComponent(projectDir);
                
            } catch (error) {
                console.warn(`⚠️  Skipping ${projectDir}: ${error.message}`);
            }
        }
    }

    async updateAppComponent(projectDir) {
        const appPath = path.join(process.cwd(), projectDir, 'src', 'App.jsx');
        
        try {
            // Read the fixed segments
            const segmentPath = path.join(process.cwd(), projectDir, 'data', 'segments.json');
            const fixedSegments = JSON.parse(await fs.readFile(segmentPath, 'utf8'));
            
            // Read the App.jsx file
            let appContent = await fs.readFile(appPath, 'utf8');
            
            // Replace the embedded segments data
            const segmentsDataRegex = /const segmentsData = \[[\s\S]*?\];/;
            const newSegmentsData = `const segmentsData = ${JSON.stringify(fixedSegments, null, 2)};`;
            
            appContent = appContent.replace(segmentsDataRegex, newSegmentsData);
            
            // Write back to file
            await fs.writeFile(appPath, appContent);
            console.log(`✅ Updated ${appPath} with cleaned segment data`);
            
        } catch (error) {
            console.error(`❌ Error updating App component: ${error.message}`);
        }
    }
}

// CLI interface
async function main() {
    const cleaner = new SegmentCleaner();
    
    const args = process.argv.slice(2);
    
    if (args.length === 0) {
        console.log('🚀 Fixing all projects...');
        await cleaner.fixAllProjects();
    } else {
        // Fix specific file
        const segmentFile = args[0];
        await cleaner.fixSegmentFile(segmentFile);
    }
    
    console.log('🎉 Segment fixing complete!');
}

if (require.main === module) {
    main().catch(console.error);
}

module.exports = SegmentCleaner;