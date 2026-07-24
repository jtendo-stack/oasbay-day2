// importing the packages 
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');

const app = express();
app.use(express.urlencoded({ extended: true }));

if (fs.existsSync('./oasbay.sqlite'))
  fs.unlinkSync('./oasbay.sqlite');

const db = new sqlite3.Database('./oasbay.sqlite');
db.serialize(() => {
  db.run(`CREATE TABLE technicians (
    id INTEGER PRIMARY KEY,
    username TEXT,
    password TEXT,
    role TEXT
  )`);

  db.run(`INSERT INTO technicians (username, password, role) VALUES
    ('kato', 'kato2024', 'senior_technician'),
    ('admin', 'admin123', 'admin')`);

  db.run(`CREATE TABLE parts (
    id INTEGER PRIMARY KEY,
    name TEXT,
    price REAL
  )`);

  db.run(`INSERT INTO parts (id, name, price) VALUES
    (1, 'Engine oil 5w-30', 70000),
    (2, 'Brake Pads', 120000),
    (3, 'Air Filter', 45000),
    (4, 'Battery 12v', 350000),
    (5, 'Spark Plug', 15000)
  `);
});

// Home page
app.get('/', (req, res) => {
  res.send(`
  <h1>Login</h1>
  <form method="POST" action="/login">
    <input name="username" placeholder="username" required> <br><br>
    <input name="password" placeholder="password" type="password" required> <br><br>
    <button>Login</button>
  </form>
  `);
});

// Login
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const query = `SELECT * FROM technicians WHERE username = ? AND password = ?`;
  
  db.get(query, [username, password], (err, row) => {
    if (err) return res.send('Error');
    if (row) return res.send(`
      <h2>Welcome ${row.username}!</h2>
      <p>Role: ${row.role}</p>
      <h3>Search Parts:</h3>
      <ul>
        <li><a href="/search-vulnerable">❌ Vulnerable Search</a></li>
        <li><a href="/search-safe">✅ Safe Search</a></li>
      </ul>
      <p><a href="/">Logout</a></p>
    `);
    else res.send('<h2>Invalid credentials</h2><p><a href="/">Back</a></p>');
  });
});

// ============= VULNERABLE SEARCH ❌ =============
app.get('/search-vulnerable', (req, res) => {
  res.send(`
  <h2>❌ Vulnerable Search (SQL Injection)</h2>
  <h3>VULNERABLE CODE:</h3>
  <pre style="background:#ffcccc;padding:10px;border-left:5px solid red;">
const query = "SELECT * FROM parts WHERE name='" + partName + "'";
db.all(query, (err, rows) => { ... });
  </pre>
  
  <form method="GET" action="/search-vulnerable-query">
    <input name="partName" placeholder="Search part name..." required>
    <button>Search</button>
  </form>
  
  <h3>Try SQL Injection:</h3>
  <ul>
    <li><a href="/search-vulnerable-query?partName=Engine oil 5w-30">Normal: Engine oil 5w-30</a></li>
    <li><a href="/search-vulnerable-query?partName=' OR '1'='1">Attack: ' OR '1'='1</a></li>
  </ul>
  
  <p><a href="/">Back</a></p>
  `);
});

app.get('/search-vulnerable-query', (req, res) => {
  const { partName } = req.query;
  if (!partName) return res.send('Please provide part name <a href="/search-vulnerable">Back</a>');
  
  // ❌ VULNERABLE - String concatenation
  const query = "SELECT * FROM parts WHERE name='" + partName + "'";
  console.log('❌ Vulnerable Query:', query);
  
  db.all(query, (err, rows) => {
    if (err) return res.send('Error: ' + err.message + ' <a href="/search-vulnerable">Back</a>');
    
    let html = `<h2>Results</h2>`;
    html += `<h3>SQL Query Executed:</h3>`;
    html += `<pre style="background:#ffcccc;padding:10px;border-left:5px solid red;">${query}</pre>`;
    
    if (rows && rows.length > 0) {
      html += '<table border="1"><tr><th>ID</th><th>Name</th><th>Price</th></tr>';
      rows.forEach(row => {
        html += `<tr><td>${row.id}</td><td>${row.name}</td><td>${row.price}</td></tr>`;
      });
      html += '</table>';
    } else {
      html += 'No parts found';
    }
    
    html += '<p><a href="/search-vulnerable">Back</a></p>';
    res.send(html);
  });
});

// ============= SAFE SEARCH ✅ =============
app.get('/search-safe', (req, res) => {
  res.send(`
  <h2>✅ Safe Search (Parameterized Query)</h2>
  <h3>SAFE CODE:</h3>
  <pre style="background:#ccffcc;padding:10px;border-left:5px solid green;">
const query = "SELECT * FROM parts WHERE name = ?";
db.all(query, [partName], (err, rows) => { ... });
  </pre>
  
  <form method="GET" action="/search-safe-query">
    <input name="partName" placeholder="Search part name..." required>
    <button>Search</button>
  </form>
  
  <h3>Try SQL Injection (Protected):</h3>
  <ul>
    <li><a href="/search-safe-query?partName=Engine oil 5w-30">Normal: Engine oil 5w-30</a></li>
    <li><a href="/search-safe-query?partName=' OR '1'='1">Attack Attempt: ' OR '1'='1 (Protected!)</a></li>
  </ul>
  
  <p><a href="/">Back</a></p>
  `);
});

app.get('/search-safe-query', (req, res) => {
  const { partName } = req.query;
  if (!partName) return res.send('Please provide part name <a href="/search-safe">Back</a>');
  
  // ✅ SAFE - Parameterized query
  const query = "SELECT * FROM parts WHERE name = ?";
  console.log('✅ Safe Query:', query, 'Params:', [partName]);
  
  db.all(query, [partName], (err, rows) => {
    if (err) return res.send('Error: ' + err.message + ' <a href="/search-safe">Back</a>');
    
    let html = `<h2>Results</h2>`;
    html += `<h3>SQL Query Pattern:</h3>`;
    html += `<pre style="background:#ccffcc;padding:10px;border-left:5px solid green;">${query}</pre>`;
    html += `<h3>Parameter Value:</h3>`;
    html += `<pre style="background:#e6f3ff;padding:10px;">"${partName}"</pre>`;
    html += `<p>Input is treated as DATA, not SQL code</p>`;
    
    if (rows && rows.length > 0) {
      html += '<table border="1"><tr><th>ID</th><th>Name</th><th>Price</th></tr>';
      rows.forEach(row => {
        html += `<tr><td>${row.id}</td><td>${row.name}</td><td>${row.price}</td></tr>`;
      });
      html += '</table>';
    } else {
      html += 'No parts found';
    }
    
    html += '<p><a href="/search-safe">Back</a></p>';
    res.send(html);
  });
});

app.listen(3000, () => console.log('🚀 Running at http://localhost:3000'))
