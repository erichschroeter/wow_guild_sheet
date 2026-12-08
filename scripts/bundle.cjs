const { copyFileSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');

const files = ['Core', 'Api', 'Refresh', 'Store', 'Queue', 'App'];
mkdirSync('build', {recursive: true});
writeFileSync('build/Code.js', files.map(file => readFileSync(`dist/${file}.js`, 'utf8')).join('\n'));
copyFileSync('src/appsscript.json', 'build/appsscript.json');
