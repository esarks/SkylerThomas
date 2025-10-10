const fs = require('fs');
const { marked } = require('marked');

function markdownToHTML(markdown) {
  const audioLinks = [];
  const audioPlaceholder = '___AUDIO_PLACEHOLDER_';

  markdown = markdown.replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+\.mp3)\)\s*\*\(Right-click[^)]*\)\*/gi, (match, text, url) => {
    const index = audioLinks.length;
    audioLinks.push(url);
    console.log(`Found audio link ${index}: ${url}`);
    return `\n\n${audioPlaceholder}${index}___\n\n`;
  });

  console.log('\nAfter placeholder replacement:');
  console.log(markdown);

  let html = marked(markdown);

  console.log('\nAfter marked conversion:');
  console.log(html);

  html = html.replace(new RegExp(`<p>${audioPlaceholder}(\\d+)___</p>`, 'g'), (match, index) => {
    const shortcode = `[audio src="${audioLinks[parseInt(index)]}"]`;
    console.log(`\nReplacing ${match} with ${shortcode}`);
    return shortcode;
  });

  return html;
}

const testMd = '**Chapter 1** - Description\n\n[I Will Rise](https://www.skylerthomas.com/wp-content/uploads/2025/03/I-Will-Rise-Duet.mp3) *(Right-click to open in new tab)*';

console.log('Input markdown:');
console.log(testMd);
console.log('\n---\n');

const result = markdownToHTML(testMd);

console.log('\n---\n');
console.log('Final HTML:');
console.log(result);
