import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Initialize Google GenAI if API key is present
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

// In-memory persistent data store for demo / server persistence
let watchlist: string[] = ['m1', 's1', 'b1'];
let watchHistory: { id: string; progress: number; updatedAt: string }[] = [
  { id: 'm1', progress: 45, updatedAt: new Date().toISOString() }
];

const catalog = [
  // Movies
  {
    id: 'm1',
    title: 'The Kambo Chronicles: Return of the Legend',
    category: 'movies',
    genre: 'Action / Thriller',
    year: 2025,
    rating: 'PG-13',
    duration: '2h 15m',
    match: '98% Match',
    description: 'An elite operative uncovers a global conspiracy threatening the digital underworld, fighting to restore justice across borders.',
    thumbnail: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    featured: true
  },
  {
    id: 'm2',
    title: 'Savannah Gold',
    category: 'movies',
    genre: 'Adventure / Drama',
    year: 2024,
    rating: 'TV-14',
    duration: '1h 50m',
    match: '95% Match',
    description: 'Two rival treasure hunters form an uneasy alliance to locate a legendary artifact hidden deep within the East African savannah.',
    thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    featured: false
  },
  {
    id: 'm3',
    title: 'Nairobi Midnight',
    category: 'movies',
    genre: 'Crime / Mystery',
    year: 2025,
    rating: 'TV-MA',
    duration: '2h 02m',
    match: '92% Match',
    description: 'A brilliant detective navigates the neon-lit alleys of Nairobi to solve a high-profile art heist before dawn.',
    thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    featured: false
  },
  
  // Series
  {
    id: 's1',
    title: 'Swahili Empire: Rise of Kings',
    category: 'series',
    genre: 'Historical Drama',
    year: 2024,
    rating: 'TV-MA',
    seasons: '2 Seasons (18 Episodes)',
    match: '99% Match',
    description: 'Witness the magnificent trade networks, political intrigue, and legendary monarchs of the ancient East African coast.',
    thumbnail: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    featured: true
  },
  {
    id: 's2',
    title: 'Silicon Savannah',
    category: 'series',
    genre: 'Tech / Drama',
    year: 2025,
    rating: 'TV-14',
    seasons: '1 Season (8 Episodes)',
    match: '94% Match',
    description: 'Young visionary engineers race against venture capitalists and corporate giants to launch Africa’s most ambitious fintech revolution.',
    thumbnail: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackSeeTheWorld.mp4',
    featured: false
  },

  // Bongo Movies
  {
    id: 'b1',
    title: 'Mtaa wa Dhahabu',
    category: 'bongo',
    genre: 'Swahili Drama / Romance',
    year: 2025,
    rating: 'TV-14',
    duration: '1h 45m',
    match: '97% Match',
    description: 'Mapenzi, usaliti na mafanikio yanapogongana katika mtaa wenye shughuli nyingi jijini Dar es Salaam.',
    thumbnail: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    featured: true
  },
  {
    id: 'b2',
    title: 'Siri ya Familia',
    category: 'bongo',
    genre: 'Family / Drama',
    year: 2024,
    rating: 'PG',
    duration: '2h 10m',
    match: '93% Match',
    description: 'Urithi wa familia unapoleta mgogoro mkubwa, ukweli wa zamani unaanza kujitokeza wazi.',
    thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4',
    featured: false
  },

  // Music
  {
    id: 'mu1',
    title: 'Kambo Vibes - Afrobeat Live Mix 2025',
    category: 'music',
    genre: 'Afrobeat / Amapiano',
    year: 2025,
    duration: '45m',
    match: '99% Match',
    description: 'The ultimate Amapiano and Afrobeat session featuring top East and West African DJs and live performances.',
    thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    featured: true
  },
  {
    id: 'mu2',
    title: 'Swahili Soul Session',
    category: 'music',
    genre: 'R&B / Acoustic',
    year: 2025,
    duration: '1h 12m',
    match: '96% Match',
    description: 'Soothing coastal rhythms, acoustic guitar melodies, and soulful vocals recorded live in Zanzibar.',
    thumbnail: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    featured: false
  },

  // Live Channels
  {
    id: 'l1',
    title: 'KAMBO TV 1 HD (Live)',
    category: 'live',
    genre: 'General Entertainment & Blockbusters',
    currentShow: 'Prime Time Live Movie Hour',
    viewers: '14.2K Watching',
    thumbnail: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    featured: true
  },
  {
    id: 'l2',
    title: 'KAMBO Sports & Bongo Channel',
    category: 'live',
    genre: 'Sports, Swahili Drama & Music',
    currentShow: 'Afrobeat Countdown 2025',
    viewers: '8.9K Watching',
    thumbnail: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    featured: false
  }
];

// API Routes
app.get('/api/catalog', (req, res) => {
  const { category, search } = req.query;
  let items = catalog;
  if (category && category !== 'all') {
    items = items.filter(item => item.category === category);
  }
  if (search && typeof search === 'string') {
    const q = search.toLowerCase();
    items = items.filter(item => 
      item.title.toLowerCase().includes(q) || 
      item.genre.toLowerCase().includes(q) ||
      (item.description && item.description.toLowerCase().includes(q))
    );
  }
  res.json(items);
});

app.get('/api/watchlist', (req, res) => {
  const items = catalog.filter(item => watchlist.includes(item.id));
  res.json(items);
});

app.post('/api/watchlist', (req, res) => {
  const { id } = req.body;
  if (!id) return res.status(400).json({ error: 'Missing item id' });
  if (watchlist.includes(id)) {
    watchlist = watchlist.filter(itemId => itemId !== id);
  } else {
    watchlist.push(id);
  }
  res.json({ success: true, watchlist });
});

app.get('/api/history', (req, res) => {
  const historyWithDetails = watchHistory.map(h => ({
    ...h,
    item: catalog.find(c => c.id === h.id)
  })).filter(h => h.item);
  res.json(historyWithDetails);
});

app.post('/api/history', (req, res) => {
  const { id, progress } = req.body;
  if (!id) return res.status(400).json({ error: 'Missing item id' });
  const existing = watchHistory.find(h => h.id === id);
  if (existing) {
    existing.progress = progress || existing.progress;
    existing.updatedAt = new Date().toISOString();
  } else {
    watchHistory.unshift({ id, progress: progress || 0, updatedAt: new Date().toISOString() });
  }
  res.json({ success: true, watchHistory });
});

// AI Guide Bot endpoint using Gemini SDK
app.post('/api/ai/chat', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        reply: "Hello! I am your KAMBO BRAND TV Guide. It looks like the GEMINI_API_KEY is not configured yet, but I recommend checking out 'The Kambo Chronicles' or 'Swahili Empire'!"
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `You are Bot, the friendly, knowledgeable AI streaming guide for KAMBO BRAND TV. KAMBO BRAND TV features movies, series, Bongo movies (Swahili dramas), music videos, and live TV. Help the user discover shows, recommend what to watch based on their mood, or explain plots. User query: ${prompt}`
            }
          ]
        }
      ]
    });

    res.json({ reply: response.text || "Enjoy streaming on KAMBO BRAND TV!" });
  } catch (error: any) {
    console.error('AI Chat Error:', error);
    res.status(500).json({ error: error.message || 'AI service error' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        res.sendFile(path.resolve(distPath, 'index.html'));
      });
    }
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`KAMBO BRAND TV running on http://localhost:${PORT}`);
  });
}

startServer();
