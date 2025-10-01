const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, 'dist', 'index.html');
let content = fs.readFileSync(htmlPath, 'utf8');

// Fix the path references
content = content.replace('../dist/index.js', 'index.js');
content = content.replace('../dist/index.css', 'index.css');

// Add CSS link if it's not there and fix the script tag
if (!content.includes('<link rel="stylesheet" href="index.css">')) {
    content = content.replace(
        '<script src="index.js"></script>',
        '    <link rel="stylesheet" href="index.css">\n    <script src="index.js"></script>'
    );
}

fs.writeFileSync(htmlPath, content, 'utf8');
console.log('HTML file fixed successfully');