const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});
const PORT = 4000;
app.use(cors());
// Serve static files from React build
app.use(express.static(path.join(__dirname, 'build')));
// Serve static files from public folder
app.use('/public', express.static(path.join(__dirname, 'public')));
// Fallback: serve React index.html for any unknown route
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// API: GET /api/certificates-index
app.get('/api/certificates-index', (req, res) => {
  const CERT_DIR = path.join(__dirname, 'public', 'certificates');
  const index = {};
  if (!fs.existsSync(CERT_DIR)) return res.json(index);
  const schools = fs.readdirSync(CERT_DIR);
  schools.forEach(school => {
    const schoolPath = path.join(CERT_DIR, school);
    index[school] = [];
    if (fs.statSync(schoolPath).isDirectory()) {
      const classes = fs.readdirSync(schoolPath);
      classes.forEach(className => {
        const classPath = path.join(schoolPath, className);
        if (fs.statSync(classPath).isDirectory()) {
          const sections = fs.readdirSync(classPath);
          sections.forEach(section => {
            const sectionPath = path.join(classPath, section);
            if (fs.statSync(sectionPath).isDirectory()) {
              const files = fs.readdirSync(sectionPath);
              files.forEach(file => {
                // Add all files (jpg, jpeg, png, pdf)
                if (file.match(/\.(jpg|jpeg|png|pdf)$/i)) {
                  index[school].push(
                    `certificates/${school}/${className}/${section}/${file}`
                  );
                }
              });
            }
          });
        }
      });
    }
  });
  res.json(index);
});

server.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});

// Watch certificates folder for changes and emit updates
const CERT_DIR = path.join(__dirname, 'public', 'certificates');
if (fs.existsSync(CERT_DIR)) {
  fs.watch(CERT_DIR, { recursive: true }, (eventType, filename) => {
    io.emit('certificatesChanged');
  });
}
