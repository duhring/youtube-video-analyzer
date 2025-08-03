#!/bin/bash

echo "🚀 Starting August 1 All-In Pocast development server..."

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Start the development server
npm run dev