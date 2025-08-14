
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

const users = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'users.json'), 'utf8'));
const resources = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'resources.json'), 'utf8'));

function auth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({error:'No token'});
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch (e) { return res.status(401).json({error:'Invalid token'}); }
}

app.post('/api/login', (req,res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email.toLowerCase() === String(email).toLowerCase() && u.password === password);
  if (!user) return res.status(401).json({error:'Invalid credentials'});
  const token = jwt.sign({ email:user.email, role:user.role, name:user.name }, JWT_SECRET, { expiresIn:'8h' });
  res.json({ token, user: { email:user.email, role:user.role, name:user.name } });
});

app.get('/api/resources', (req,res) => res.json(resources));

app.get('/api/admin/stats', auth, (req,res) => {
  if (req.user.role !== 'admin') return res.status(403).json({error:'Forbidden'});
  const stats = {
    users: { admins: 1, teachers: 1, students: 1, total: users.length },
    downloads: 132,
    uploads: 18,
    mostViewed: resources.storybooks.slice(0,3).map(r => r.title),
    activityWeekly: [5,12,9,14,18,22,15]
  };
  res.json(stats);
});

app.get('/api/health', (req,res) => res.json({ ok:true }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`LRMS–Sagay server running on :${PORT}`));
