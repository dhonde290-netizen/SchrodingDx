const fs = require('fs');
const path = require('path');

const slidesDir = 'scratch_pptx/ppt/slides';
if (!fs.existsSync(slidesDir)) {
    console.log('No slides dir found');
    process.exit(0);
}

const slides = fs.readdirSync(slidesDir).filter(f => f.startsWith('slide') && f.endsWith('.xml'));
slides.sort((a, b) => parseInt(a.replace('slide', '')) - parseInt(b.replace('slide', '')));

for (const slide of slides) {
    const content = fs.readFileSync(path.join(slidesDir, slide), 'utf8');
    const matches = [...content.matchAll(/<a:t.*?>(.*?)<\/a:t>/g)];
    if (matches.length > 0) {
        console.log(`\n--- ${slide} ---`);
        matches.forEach(m => {
            if (m[1].trim()) console.log(m[1]);
        });
    }
}
