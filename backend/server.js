// ... your existing imports
const express = require('express');
const session = require('express-session');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');

const app = express();
app.use(express.json());

app.use(cors({
  origin: 'http://localhost:3000', // Your frontend URL
  credentials: true
}));

app.use(session({
  secret: 'your_secret_key',
  resave: false,
  saveUninitialized: true
}));

const uri = 'mongodb://127.0.0.1:27017';
const dbName = 'book-recommendation';
let db;

async function connectMongo() {
  try {
    const client = new MongoClient(uri, { useUnifiedTopology: true });
    await client.connect();
    console.log('✅ Connected to MongoDB');
    db = client.db(dbName);
  } catch (err) {
    console.error('❌ Mongo connection failed:', err);
  }
}

async function startServer() {
  await connectMongo();
  setupRoutes();

  app.listen(5000, () => {
    console.log('🚀 Server is running on port 5000');
  });
}

function setupRoutes() {
  // Health check
  app.get('/', (req, res) => res.send('✅ Backend is running!'));

  // Signup
  app.post('/signup', async (req, res) => {
    const { username, password } = req.body;
    const existingUser = await db.collection('users').findOne({ username });
    if (existingUser) {
      return res.json({ success: false, message: 'Username already exists' });
    }
    await db.collection('users').insertOne({ username, password });
    res.json({ success: true, message: 'Signup successful' });
  });

  // Login
  app.post('/login', (req, res) => {
    const { username } = req.body;
    if (!username) return res.status(400).json({ success: false, message: 'Username required' });

    req.session.user = { username };
    res.json({ success: true, message: `Logged in as ${username}` });
  });

  // Logout
  app.post('/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true, message: 'Logged out successfully' });
  });

  // Get all books
  app.get('/books', async (req, res) => {
    if (!db) return res.status(500).send('DB not connected');
    const books = await db.collection('books').find({}).toArray();
    res.json(books);
  });

  // Add a book
  app.post('/book', async (req, res) => {
    const { title, author } = req.body;
    if (!title || !author) {
      return res.status(400).json({ success: false, message: 'Title and Author required' });
    }

    try {
      await db.collection('books').insertOne({ title, author });
      res.json({ success: true, message: 'Book added successfully' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Could not add book' });
    }
  });

  // ✅ Remove a book by ID
  app.delete('/book/:id', async (req, res) => {
    const bookId = req.params.id;

    if (!ObjectId.isValid(bookId)) {
      return res.status(400).json({ success: false, message: 'Invalid book ID' });
    }

    try {
      await db.collection('books').deleteOne({ _id: new ObjectId(bookId) });
      res.json({ success: true, message: 'Book removed successfully' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Could not remove book' });
    }
  });

  // Search books
  app.get('/search', async (req, res) => {
    const { query } = req.query;
    if (!query) return res.json([]);

    try {
      const searchResult = await db.collection('books').find({
        $or: [
          { title: { $regex: query, $options: 'i' } },
          { author: { $regex: query, $options: 'i' } }
        ]
      }).toArray();

      res.json(searchResult);
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Search failed' });
    }
  });

  // Get favorites for logged-in user
  app.get('/favorites', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ success: false, message: 'Not logged in' });

    const favorites = await db.collection('favorites').find({ username: req.session.user.username }).toArray();
    const bookIds = favorites.map(f => f.bookId);

    if (!bookIds.length) return res.json([]);

    const favoriteBooks = await db.collection('books').find({ _id: { $in: bookIds } }).toArray();
    res.json(favoriteBooks);
  });

  // Add to favorites
  app.post('/favorite', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ success: false, message: 'Not logged in' });

    const { bookId } = req.body;

    try {
      await db.collection('favorites').insertOne({
        username: req.session.user.username,
        bookId: new ObjectId(bookId)
      });
      res.json({ success: true, message: 'Added to favorites' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Could not add favorite' });
    }
  });

  // Remove from favorites
  app.delete('/favorite/:id', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ success: false, message: 'Not logged in' });

    const bookId = req.params.id;

    try {
      await db.collection('favorites').deleteOne({
        username: req.session.user.username,
        bookId: new ObjectId(bookId)
      });

      res.json({ success: true, message: 'Removed from favorites' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Could not remove favorite' });
    }
  });
}

startServer();
