# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Repository Overview

This is a React-based video analysis application that provides an interactive interface for exploring YouTube video content through AI-generated segments. The project demonstrates a complete video analysis workflow with embedded video playback, segment navigation, and real-time synchronization.

## Project Architecture

### Core Technology Stack
- **React 18** with hooks and functional components
- **Vite** as the build tool and development server
- **Framer Motion** for smooth animations and transitions
- **Lucide React** for consistent iconography
- **Tailwind CSS** (via utility classes) for styling
- **Custom CSS** for video player controls and animations

### Application Structure
- **Single Page Application**: All functionality contained in `src/App.jsx`
- **Embedded Data**: Segment data is directly embedded in the component (not fetched externally)
- **Local Video**: Video file served from `public/videos/video.mp4`
- **Screenshot Integration**: Thumbnail images in `public/screenshots/` corresponding to each segment

### Key Components Architecture

#### Video Player Integration
- Native HTML5 video element with custom controls
- Real-time synchronization between video playback and segment highlighting
- Time tracking for current segment detection
- Jump-to-segment functionality with automatic playback

#### Segment Management
- Segments contain: id, title, startTime/endTime (both string and seconds), description, keyQuote, category, priority, keywords, filename
- Real-time current segment detection based on video time
- Interactive segment cards with click-to-play functionality
- Modal detail view for expanded segment information

#### Data Flow Pattern
```
segmentsData (embedded) → filteredSegments (search/filter) → UI components
video.currentTime → currentSegment detection → visual highlighting
segment click → video.currentTime update → playback control
```

## Common Development Commands

### Development Server
```bash
# Start development server (opens automatically on port 3000)
npm run dev

# Alternative start method
./start.sh

# Preview production build
npm run preview
```

### Build Process
```bash
# Production build
npm run build

# Serve production build locally
npm run serve
```

### Installation
```bash
# Install all dependencies
npm install
```

## Key Features & Implementation

### Video Synchronization System
- Video time tracking via `handleTimeUpdate()` updates `currentTime` state
- Current segment detection compares `currentTime` against `startSeconds`/`endSeconds`
- Visual feedback through ring highlighting and "Now Playing" indicator
- Seamless jump-to-segment with `jumpToSegment()` function

### Search & Filter System
- **Text Search**: Searches across segment titles and keywords
- **Category Filter**: Dropdown filter by segment category
- **Real-time Filtering**: Updates UI immediately as user types/selects
- **View Modes**: Toggle between grid and list layouts

### Responsive Design Pattern
- Mobile-first approach with responsive breakpoints
- Flexible grid system (1 col mobile → 2 col tablet → 3 col desktop)
- List view optimized for narrow screens
- Touch-friendly interaction targets

## Data Structure Standards

### Segment Object Schema
```javascript
{
  id: number,
  title: string,
  startTime: string, // "MM:SS" or "HH:MM:SS"
  endTime: string,
  startSeconds: number, // for video.currentTime comparison
  endSeconds: number,
  description: string,
  keyQuote: string,
  category: string,
  priority: "high" | "medium" | "low",
  keywords: string[],
  filename: string // corresponds to screenshot file
}
```

### File Organization Pattern
- **Video**: `public/videos/video.mp4`
- **Screenshots**: `public/screenshots/{filename}.jpg`
- **Data**: `data/segments.json` (external) + embedded in component
- **Metadata**: `project-summary.json` contains project info

## Styling Architecture

### CSS Organization
- **Global Styles**: `src/index.css` contains reset, fonts, utilities
- **Inline Styles**: Tailwind-style utility classes directly in JSX
- **Custom Properties**: CSS variables for consistent theming
- **Animation Classes**: Custom keyframes and transition utilities

### Design System
- **Color Palette**: Dark theme with blue accents, white/gray text
- **Gradients**: `bg-gradient-to-br from-slate-900 via-blue-900 to-slate-800`
- **Glass Effect**: `bg-white/10 backdrop-blur-md border border-white/20`
- **Typography**: Inter font family with multiple weights
- **Shadows & Depth**: Subtle elevation with backdrop blur

### Responsive Breakpoints
- **Mobile**: Default styles
- **Tablet**: `md:` prefix (768px+)
- **Desktop**: `lg:` prefix (1024px+)
- **Container**: `max-w-7xl mx-auto` pattern for content width

## Animation & Interaction Patterns

### Framer Motion Usage
- **Layout Animations**: `motion.div` with `layout` prop for smooth transitions
- **Page Transitions**: `AnimatePresence` for enter/exit animations
- **Hover Effects**: `whileHover={{ y: -5 }}` for subtle feedback
- **Modal Animations**: Scale and opacity transitions for overlays

### User Experience Flow
1. **Landing**: Video player prominently displayed with controls
2. **Browsing**: Segment cards with hover effects and priority indicators
3. **Navigation**: Search and filter tools with immediate feedback
4. **Playback**: Click segment → video jumps → current segment highlighting
5. **Detail View**: Modal with expanded segment information

## Development Guidelines

### Component Organization
- Keep `App.jsx` as main component (current architecture)
- Segment data embedded directly (no external API calls)
- Use React hooks for state management (useState, useRef, useEffect)
- Maintain video ref for direct DOM manipulation

### Performance Considerations
- Video element uses native HTML5 controls for better performance
- Screenshots use error handling with fallback SVG placeholders
- Framer Motion animations are GPU-accelerated
- Search/filter operations use efficient array methods

### Error Handling Patterns
- Image fallbacks for missing screenshots
- Video source fallback messages
- Graceful degradation for unsupported browsers
- Console error handling for media loading issues

## Project Context

This appears to be part of a larger YouTube video analysis system that:
- Downloads YouTube videos locally
- Generates AI-powered segment analysis
- Creates screenshot thumbnails for each segment
- Builds interactive React applications for content exploration

The project represents a complete video analysis workflow from raw YouTube content to polished interactive presentation.