// ঐচ্ছিক (নিজের কম্পিউটারে একবার চালান): পুরনো ফাইল থেকে ছবি বের করে দেয়
//   node extract-assets.js landing পুরনো-ল্যান্ডিং.html     -> banner.jpg
//   node extract-assets.js app পুরনো-অ্যাপ.html               -> banner.webp (ডিফল্ট স্লাইডার ব্যানার)
const fs = require('fs');
const [kind, file] = process.argv.slice(2);
const src = fs.readFileSync(file, 'utf8');
const grab = (re, out) => { const m = src.match(re); if (m) { fs.writeFileSync(out, Buffer.from(m[1], 'base64')); console.log(out + ' তৈরি'); } else console.log(out + ' পাওয়া যায়নি'); };
if (kind === 'landing') grab(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/, 'banner.jpg');
if (kind === 'app') grab(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/, 'banner.webp');
