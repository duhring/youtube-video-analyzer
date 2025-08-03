import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, X, Clock, ExternalLink } from 'lucide-react';
import './clean-styles.css';

// Segment data embedded directly
const segmentsData = [
  {
    "id": 1,
    "title": "Today's number, $15 billion",
    "startTime": "00:00",
    "endTime": "07:20",
    "startSeconds": 0,
    "endSeconds": 440,
    "description": "Ed likes to think he's important, but above all this \" And so I read her the riot act, which she was not used to because, you know, she's used to everyone kissing her ass",
    "keyQuote": "\"Ed likes to think he's important, but above all this\"",
    "category": "Analysis",
    "priority": "high",
    "keywords": [
      "important"
    ],
    "filename": "segment1"
  },
  {
    "id": 2,
    "title": "We can't have that",
    "startTime": "14:40",
    "endTime": "22:00",
    "startSeconds": 880,
    "endSeconds": 1320,
    "description": "So, I think that dynamic um, is incredibly important to watch because for the, you know, many years that we've been expanding and running a goods trade deficit, we've been expanding and running a services surplus in addition to a capital account surplus However, some of the declines we've seen recently in services like in the lodging and the hotel and the leisure space um have been pretty strong",
    "keyQuote": "\"So, I think that dynamic um, is incredibly important to watch because for the, you know, many years that we've been expanding and running a goods trade deficit, we've been expanding and running a services surplus in addition to a capital account surplus\"",
    "category": "Analysis",
    "priority": "high",
    "keywords": [
      "important"
    ],
    "filename": "segment2"
  },
  {
    "id": 3,
    "title": "We'll be right back",
    "startTime": "22:00",
    "endTime": "29:20",
    "startSeconds": 1320,
    "endSeconds": 1760,
    "description": "Stop moving it around based on the sector because ultimately companies will be able to adjust I think it'll be harder for smaller companies because they just don't have the the balance sheets or the cash positions or, you know, the flexibility to be able to diversify their sourcing",
    "keyQuote": "\"But more show means more content to promote\"",
    "category": "Analysis",
    "priority": "high",
    "keywords": [
      "important"
    ],
    "filename": "segment3"
  },
  {
    "id": 4,
    "title": "We're back with Property Markets",
    "startTime": "36:40",
    "endTime": "44:00",
    "startSeconds": 2200,
    "endSeconds": 2640,
    "description": "It's woven into the entire experience from portfolio insights to earnings call recaps &gt;&gt; So just to press pause you're recommending sectors that have lower margins because they've been overpunished",
    "keyQuote": "\"It's woven into the entire experience from portfolio insights to earnings call recaps\"",
    "category": "Analysis",
    "priority": "high",
    "keywords": [
      "insight"
    ],
    "filename": "segment4"
  },
  {
    "id": 5,
    "title": "I mean, it's gone up significantly",
    "startTime": "44:00",
    "endTime": "51:20",
    "startSeconds": 2640,
    "endSeconds": 3080,
    "description": "I mean, it's gone up significantly So, I think that there are there are reasons for it, but I think that, you know, focusing on the long term um is is really important",
    "keyQuote": "\"I mean, it's gone up significantly\"",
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
    "title": "That's all I needed",
    "startTime": "51:20",
    "endTime": "58:40",
    "startSeconds": 3080,
    "endSeconds": 3520,
    "description": "I'm going to be strategic about what it is that I want, what it is that I value, what is important to me, what my strengths are You can get all the right test scores and you still might not get in because they might decide that they have too many Asian women from Michigan and they just don't you just don't fit into their class",
    "keyQuote": "\"I'm going to be strategic about what it is that I want, what it is that I value, what is important to me, what my strengths are\"",
    "category": "Analysis",
    "priority": "high",
    "keywords": [
      "important"
    ],
    "filename": "segment6"
  },
  {
    "id": 7,
    "title": "We've also got an inventory build that we're still working through",
    "startTime": "29:20",
    "endTime": "36:40",
    "startSeconds": 1760,
    "endSeconds": 2200,
    "description": "But as you mentioned at the beginning of the show um you know it's been actually the fastest recovery you know from a from a bare market on an intraday basis because we did hit more than 20% down for the S&amp;P on an intraday basis But again, you know, if this you would need to see a much more material hit for those sectors and industries that have really really strong profit margins because a lot of those have been the ones that have been carrying, you know, most of most of the markets gains recently",
    "keyQuote": "\"What does that tell you about the markets right now\"",
    "category": "Analysis",
    "priority": "low",
    "keywords": [
      "market",
      "business"
    ],
    "filename": "segment7"
  },
  {
    "id": 8,
    "title": "These tariffs aren't really a big deal and it's going to be fine",
    "startTime": "07:20",
    "endTime": "14:40",
    "startSeconds": 440,
    "endSeconds": 880,
    "description": "If you're in the business of services, as most of the most valuable companies in America are, you're fine because for whatever reason we've said services are okay &gt;&gt; Well, I think it's a, you know, I like that you put the market in quotes because there is a difference when you talk about, you know, the market at the index level versus at the sector or even at the industry level",
    "keyQuote": "\"What would be your view on what the market thinks\"",
    "category": "Analysis",
    "priority": "low",
    "keywords": [
      "valuable",
      "market",
      "business"
    ],
    "filename": "segment8"
  }
];

function App() {
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [debugInfo, setDebugInfo] = useState('');
  
  const videoRef = useRef(null);
  const segments = segmentsData || [];

  // Force component refresh indicator
  const [refreshKey, setRefreshKey] = useState(Date.now());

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

  const jumpToSegment = (segment) => {
    setDebugInfo(`Jumping to: ${cleanTitle(segment.title)} at ${segment.startTime}`);
    
    if (videoRef.current && segment.startSeconds !== undefined) {
      videoRef.current.currentTime = segment.startSeconds;
      videoRef.current.play().catch(e => {
        setDebugInfo(`Ready at ${segment.startTime} - Click play button if needed`);
      });
      setIsPlaying(true);
      
      // Smooth scroll to video player
      videoRef.current.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center' 
      });
    }
  };

  const testModalOpen = () => {
    setDebugInfo('Testing modal open...');
    setIsVideoModalOpen(true);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const cleanTitle = (title) => {
    // Clean up the title by removing timestamp artifacts
    return title.replace(/<\d{2}:\d{2}:\d{2}/g, '').trim();
  };

  const cleanDescription = (desc) => {
    // Clean up description by removing timestamp and HTML artifacts
    return desc.replace(/\d+><c>|<\/c>|<\d{2}:\d{2}:\d{2}/g, '').trim();
  };

  return (
    <div key={refreshKey} className="min-h-screen force-white-bg force-serif" style={{
      backgroundColor: 'white',
      color: '#1a1a1a',
      fontFamily: 'Charter, Georgia, serif'
    }}>
      {/* Header */}
      <div className="max-w-6xl mx-auto px-8 py-16" style={{
        backgroundColor: 'white',
        fontFamily: 'Charter, Georgia, serif'
      }}>
        {/* Centered Title Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4 border-b-2 border-b-gray-900 inline-block pb-2">
            Market Update, August 1
          </h1>
          <p className="text-lg text-gray-600 mt-6 max-w-2xl mx-auto">
            An interactive video analysis exploring key market insights and economic trends.
          </p>
        </div>

        {/* Centered Video Player Section */}
        <div className="flex justify-center mb-12">
          <div style={{
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '16px',
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
            width: '600px',
            maxWidth: '100%'
          }}>
            <div style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '16/10',
              backgroundColor: '#000',
              borderRadius: '6px',
              overflow: 'hidden',
              marginBottom: '12px'
            }}>
              <video
                ref={videoRef}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                controls
              >
                <source src="./videos/video.mp4" type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>
            
            {/* Video Info Bar */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '8px 0',
              borderTop: '1px solid #f3f4f6',
              fontSize: '14px'
            }}>
              <div style={{ fontFamily: 'Charter, Georgia, serif' }}>
                <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '2px' }}>
                  {debugInfo || 'Currently playing'}
                </p>
                <p style={{ fontSize: '13px', color: '#9ca3af' }}>
                  {formatTime(currentTime)} / {formatTime(duration)}
                  {isPlaying && <span style={{ marginLeft: '8px', color: '#22c55e' }}>● Playing</span>}
                </p>
              </div>
              <div style={{ fontSize: '11px', color: '#9ca3af', textAlign: 'right' }}>
                {segments.length} segments<br/>
                <span style={{ fontSize: '10px' }}>Click below to jump</span>
              </div>
            </div>
          </div>
        </div>

        {/* Centered Key Highlights Section */}
        <div className="text-center mb-16">
          <h2 className="text-2xl font-bold mb-8">Key Segments</h2>
          <div className="card-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.5rem',
            background: 'white'
          }}>
            {segments.map((segment, index) => (
              <motion.article
                key={segment.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                style={{
                  backgroundColor: 'white !important',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.5rem',
                  boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  fontFamily: 'Charter, Georgia, serif',
                  color: '#1a1a1a'
                }}
                className="card-container group"
                onClick={() => jumpToSegment(segment)}
              >
                {/* Card Image */}
                <div style={{ position: 'relative' }}>
                  <img
                    src={`./screenshots/${segment.filename}.jpg`}
                    alt={cleanTitle(segment.title)}
                    style={{
                      width: '100%',
                      height: '200px',
                      objectFit: 'cover',
                      transition: 'transform 0.3s ease'
                    }}
                    onError={(e) => {
                      e.target.src = '/api/placeholder/400/200';
                    }}
                  />
                  <div style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    backgroundColor: 'rgba(0, 0, 0, 0.75)',
                    color: 'white',
                    fontSize: '12px',
                    padding: '4px 8px',
                    borderRadius: '4px'
                  }}>
                    {segment.startTime}
                  </div>
                  {segment.priority === 'high' && (
                    <div style={{
                      position: 'absolute',
                      top: '12px',
                      left: '12px',
                      backgroundColor: '#ef4444',
                      color: 'white',
                      fontSize: '12px',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontWeight: '500'
                    }}>
                      Priority
                    </div>
                  )}
                  {/* Play overlay */}
                  <div style={{
                    position: 'absolute',
                    top: '0',
                    left: '0',
                    right: '0',
                    bottom: '0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: '0',
                    transition: 'opacity 0.3s ease'
                  }} className="group-hover:opacity-100">
                    <div style={{
                      backgroundColor: 'rgba(0, 0, 0, 0.75)',
                      borderRadius: '50%',
                      padding: '12px'
                    }}>
                      <Play size={24} style={{ color: 'white', marginLeft: '2px' }} />
                    </div>
                  </div>
                </div>

                {/* Card Content */}
                <div style={{ padding: '20px' }}>
                  <h3 style={{
                    fontSize: '18px',
                    fontWeight: '600',
                    marginBottom: '8px',
                    color: '#111827',
                    lineHeight: '1.4'
                  }}>
                    {cleanTitle(segment.title)}
                  </h3>
                  <p style={{
                    color: '#6b7280',
                    fontSize: '14px',
                    marginBottom: '16px',
                    lineHeight: '1.4',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {cleanDescription(segment.description)}
                  </p>
                  
                  {/* Card Footer */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                    color: '#6b7280'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12} />
                      <span>{segment.startTime}</span>
                    </div>
                    <span style={{
                      textTransform: 'uppercase',
                      letterSpacing: '0.025em',
                      fontWeight: '500'
                    }}>
                      {segment.category}
                    </span>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>

        {/* Centered Footer */}
        <div className="text-center py-8 border-t border-gray-200 mt-16">
          <p className="text-gray-500 text-sm">
            Interactive video analysis generated on August 2, 2025
          </p>
          <p className="text-gray-400 text-xs mt-2">
            {segments.length} segments • {formatTime(duration || 3520)} total duration
          </p>
        </div>
      </div>

    </div>
  );
}

export default App;