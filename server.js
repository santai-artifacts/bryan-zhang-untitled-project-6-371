const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Database setup
const db = new Database(path.join(__dirname, 'comments.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    avatar_seed TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Seed some initial comments if table is empty
const count = db.prepare('SELECT COUNT(*) as c FROM comments').get();
if (count.c === 0) {
  const insert = db.prepare('INSERT INTO comments (name, avatar_seed, message) VALUES (?, ?, ?)');
  insert.run('Alex Rivera', 'alex', 'This is such a clean app! Love the minimal design.');
  insert.run('Jordan Lee', 'jordan', 'Really useful for gathering feedback. Keep it up!');
  insert.run('Sam Chen', 'sam', 'First time using this — super smooth experience. 👌');
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// GET all comments (newest first)
app.get('/api/comments', (req, res) => {
  const comments = db.prepare('SELECT * FROM comments ORDER BY created_at DESC').all();
  res.json(comments);
});

// POST new comment
app.post('/api/comments', (req, res) => {
  const { name, message } = req.body;
  if (!name?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'Name and message are required.' });
  }
  if (name.trim().length > 60) return res.status(400).json({ error: 'Name too long.' });
  if (message.trim().length > 1000) return res.status(400).json({ error: 'Message too long.' });

  const avatarSeed = name.trim().toLowerCase().replace(/\s+/g, '');
  const stmt = db.prepare('INSERT INTO comments (name, avatar_seed, message) VALUES (?, ?, ?)');
  const result = stmt.run(name.trim(), avatarSeed, message.trim());

  const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(comment);
});

// DELETE a comment
app.delete('/api/comments/:id', (req, res) => {
  const { id } = req.params;
  const result = db.prepare('DELETE FROM comments WHERE id = ?').run(id);
  if (result.changes === 0) return res.status(404).json({ error: 'Comment not found.' });
  res.json({ success: true });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Comments app running at http://localhost:${PORT}`);
});
