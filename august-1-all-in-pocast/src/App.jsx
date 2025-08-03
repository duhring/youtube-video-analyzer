import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Clock, Eye, Share2, Download, ExternalLink, Search, Filter, Grid, List, Pause, Volume2, VolumeX, Maximize } from 'lucide-react';

// Segment data embedded directly
const segmentsData = [
  {
    "id": 1,
    "title": "This plug right now",
    "startTime": "00:00",
    "endTime": "13:58",
    "startSeconds": 0,
    "endSeconds": 838,
    "description": "Even if you disagree with certain items on the margins and their ability to engage with leaders doing important work I think you can argue that the AI race is more important than the space race",
    "keyQuote": "\"I think you can argue that the AI race is more important than the space race\"",
    "category": "Analysis",
    "priority": "high",
    "keywords": [
      "important"
    ],
    "filename": "segment1"
  },
  {
    "id": 2,
    "title": "That's to me very exciting",
    "startTime": "13:58",
    "endTime": "27:56",
    "startSeconds": 838,
    "endSeconds": 1676,
    "description": "And so, Freeberg, you wanted to interject about this one because this is actually I'll be honest, Saxs, I'm surprised you're saying this was the most important one to you I like that you clarified it because it was the one that was mocked or kind of like people were like what why is this important",
    "keyQuote": "\"And so those things reinforced by the various members of the cabinet I think were very important\"",
    "category": "Analysis",
    "priority": "high",
    "keywords": [
      "important"
    ],
    "filename": "segment2"
  },
  {
    "id": 3,
    "title": "We can pull up the stats",
    "startTime": "27:56",
    "endTime": "41:54",
    "startSeconds": 1676,
    "endSeconds": 2514,
    "description": "The fact that you and I are debating it is important I just want to say, you know, this is such an important point, especially to me as a content creator and somebody who spent his career in this",
    "keyQuote": "\"The fact that you and I are debating it is important\"",
    "category": "Analysis",
    "priority": "high",
    "keywords": [
      "important"
    ],
    "filename": "segment3"
  },
  {
    "id": 4,
    "title": "These deals will only go down in terms of dollar value from here",
    "startTime": "41:54",
    "endTime": "55:52",
    "startSeconds": 2514,
    "endSeconds": 3352,
    "description": "But now when I see how important AI is in the global landscape and what China is doing, I think on the margins that this idea that these copyrights will mean idea that these copyrights will mean something &gt;&gt; in my mind, I am underwriting the value of these things going to zero and I'm asking myself instead for my businesses, how are we actually building a real defensible moat and not a piece of paper that we can use to sue somebody I don't know if you guys saw this Amazon deal with the New York Times for $25 million",
    "keyQuote": "\"But now when I see how important AI is in the global landscape and what China is doing, I think on the margins that this idea that these copyrights will mean idea that these copyrights will mean something &gt;&gt; in my mind, I am underwriting the value of these things going to zero and I'm asking myself instead for my businesses, how are we actually building a real defensible moat and not a piece of paper that we can use to sue somebody\"",
    "category": "Analysis",
    "priority": "high",
    "keywords": [
      "important"
    ],
    "filename": "segment4"
  },
  {
    "id": 5,
    "title": "We're an hour in and we still have all the news",
    "startTime": "55:52",
    "endTime": "01:09:50",
    "startSeconds": 3352,
    "endSeconds": 4190,
    "description": "&gt;&gt; Okay, Saxs, this is bringing up something super important &gt;&gt; It's not insignificant",
    "keyQuote": "\"I think there are two lines worth taking significant note of\"",
    "category": "Analysis",
    "priority": "high",
    "keywords": [
      "important",
      "significant"
    ],
    "filename": "segment5"
  },
  {
    "id": 6,
    "title": "It's in the red zone, 5 yard line",
    "startTime": "01:09:50",
    "endTime": "01:23:48",
    "startSeconds": 4190,
    "endSeconds": 5028,
    "description": "So I think this is where a lot of folks are keeping a close eye on and it kind of provides a little bit of the support for the economists that are saying we should keep rates steady because if we are seeing a significant inflationary effect here it's worth noting that there's something that we need to be thoughtful about rate policy So I think in some of these categories we will see significant inflation where there is a very thin margin that the seller has in selling and in some of the categories where there's a monopoly and they have a big margin they're going to eat it because they don't want to have competition and they don't want to see pricing competition emerge",
    "keyQuote": "\"So I think this is where a lot of folks are keeping a close eye on and it kind of provides a little bit of the support for the economists that are saying we should keep rates steady because if we are seeing a significant inflationary effect here it's worth noting that there's something that we need to be thoughtful about rate policy\"",
    "category": "Analysis",
    "priority": "high",
    "keywords": [
      "insight",
      "significant"
    ],
    "filename": "segment6"
  }
];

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
    return `${mins}:${secs.toString().padStart(2, '0')}`;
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
                August 1 All-In Pocast
              </h1>
              <p className="text-blue-200">Interactive Video Analysis • {segments.length} Segments • Video Player Integrated</p>
            </div>
            <div className="flex items-center gap-4">
              
              <button className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-colors">
                <Share2 className="w-4 h-4" />
                Share
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Video Player Section */}
      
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
              <source src="./videos/video.mp4" type="video/mp4" />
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
                {currentSegment ? `Playing: ${currentSegment.title}` : 'Select a segment below to jump to that moment'}
              </div>
            </div>
          </div>
        </div>
      </div>
      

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
              className={`p-2 rounded-lg transition-colors ${viewMode === "grid" ? "bg-blue-600 text-white" : "bg-white/10 text-gray-400 hover:text-white"}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-2 rounded-lg transition-colors ${viewMode === "list" ? "bg-blue-600 text-white" : "bg-white/10 text-gray-400 hover:text-white"}`}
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
                className={`bg-white/10 backdrop-blur-md rounded-xl overflow-hidden border border-white/20 hover:border-white/40 transition-all cursor-pointer ${
                  viewMode === "list" ? "flex gap-4" : ""
                } ${currentSegment?.id === segment.id ? "ring-2 ring-blue-400" : ""}`}
                onClick={() => {
                  setSelectedSegment(segment);
                  jumpToSegment(segment);
                }}
              >
                <div className={viewMode === "list" ? "w-48 flex-shrink-0" : ""}>
                  <div className="relative">
                    <img 
                      src={`./screenshots/${segment.filename}.jpg`}
                      alt={segment.title}
                      className={`w-full object-cover ${viewMode === "list" ? "h-32" : "h-48"}`}
                      onError={(e) => {
                        e.target.src = `data:image/svg+xml;base64,${btoa('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><rect width="400" height="200" fill="#374151"/><text x="200" y="100" text-anchor="middle" dy=".3em" fill="white" font-family="Arial" font-size="14">Screenshot not available</text></svg>')}`;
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
                    <div className={`text-xs px-2 py-1 rounded ${
                      segment.priority === 'high' ? 'bg-red-600 text-white' :
                      segment.priority === 'medium' ? 'bg-yellow-600 text-white' :
                      'bg-gray-600 text-white'
                    }`}>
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
                  src={`./screenshots/${selectedSegment.filename}.jpg`}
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
                    Jump to Segment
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

export default App;