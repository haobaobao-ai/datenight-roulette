
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// Proxy endpoint for LLM APIs to avoid CORS issues
app.post('/api/chat', async (req, res) => {
  try {
    const { apiKey, baseUrl, model, messages } = req.body;

    if (!apiKey) {
      return res.status(400).json({ error: 'API Key is required' });
    }

    const targetUrl = `${baseUrl || 'https://api.openai.com/v1'}/chat/completions`;
    
    console.log(`Proxying request to: ${targetUrl} with model: ${model}`);

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model || 'gpt-3.5-turbo',
        messages: messages,
        stream: false
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Upstream API Error:', data);
      return res.status(response.status).json({ error: data.error?.message || 'Upstream API Error' });
    }

    res.json(data);
  } catch (error) {
    console.error('Proxy Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Serve static files from the React app build directory
// Assuming dist is in the project root, one level up from server/
const distPath = join(__dirname, '../dist');
app.use(express.static(distPath));

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Allow all origins for simplicity in dev
    methods: ["GET", "POST"]
  }
});

// Store room state in memory (simple version)
const rooms = {};

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  socket.on('join_room', (roomId) => {
    socket.join(roomId);
    console.log(`User ${socket.id} joined room ${roomId}`);
    
    // Send current room state to the new user if it exists
    if (rooms[roomId]) {
      socket.emit('init_state', rooms[roomId]);
    }
  });

  socket.on('update_restaurants', ({ roomId, restaurants }) => {
    if (!rooms[roomId]) rooms[roomId] = {};
    rooms[roomId].restaurants = restaurants;
    
    // Broadcast to others in the room
    socket.to(roomId).emit('update_restaurants', restaurants);
  });

  socket.on('spin', ({ roomId, rotation }) => {
    // Broadcast spin event
    socket.to(roomId).emit('spin', { rotation });
  });

  socket.on('result', ({ roomId, winner }) => {
    if (!rooms[roomId]) rooms[roomId] = {};
    rooms[roomId].winner = winner;
    
    // Broadcast result
    socket.to(roomId).emit('result', winner);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Handle React routing, return all requests to React app
app.get(/(.*)/, (req, res) => {
  res.sendFile(join(distPath, 'index.html'));
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
