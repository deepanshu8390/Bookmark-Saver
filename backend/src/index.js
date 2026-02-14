require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const http = require('http');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const bookmarkRoutes = require('./routes/bookmarks');
const userRoutes = require('./routes/user');
const { authSocket } = require('./middleware/auth');

const app = express();
const httpServer = http.createServer(app);

// CORS: allow all origins for both Express and Socket.io
const io = new Server(httpServer, {
  cors: { origin: true, credentials: true }
});

connectDB();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use('/auth', authRoutes);
app.use('/bookmarks', bookmarkRoutes);
app.use('/user', userRoutes);

io.use(authSocket);
io.on('connection', (socket) => {
  const room = socket.user?.id;
  if (room) socket.join(room);
  socket.on('disconnect', () => {});
});

app.set('io', io);
app.get('/', (req, res) => {
  res.send('Hello World');
});
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => console.log(`Server running on port ${PORT}`));
