// একবার নিজের কম্পিউটারে চালান:  node extract-assets.js আপনার-পুরনো-ফাইল.html
// এটা পুরনো ফাইল থেকে logo.jpg ও banner.webp বের করে দেবে।
const fs = require('fs');
const src = fs.readFileSync(process.argv[2] || 'original.html', 'utf8');
const j = src.match(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/);
const w = src.match(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/);
if (j) { fs.writeFileSync('logo.jpg', Buffer.from(j[1], 'base64')); console.log('logo.jpg তৈরি'); } else console.log('logo পাওয়া যায়নি');
if (w) { fs.writeFileSync('banner.webp', Buffer.from(w[1], 'base64')); console.log('banner.webp তৈরি'); } else console.log('banner পাওয়া যায়নি');
