const fs = require('fs');
const path = require('path');

const CERT_DIR = path.join(__dirname, 'public', 'certificates');
const OUT_FILE = path.join(__dirname, 'public', 'certificates-index.json');

const schools = fs.readdirSync(CERT_DIR);
const index = {};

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
              if (file.endsWith('.jpg')) {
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

fs.writeFileSync(OUT_FILE, JSON.stringify(index, null, 2));
console.log('certificates-index.json updated!');
