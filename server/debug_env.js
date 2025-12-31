require('dotenv').config();
console.log('MONGO_URI Length:', (process.env.MONGO_URI || '').length);
console.log('MONGO_URI Value:', process.env.MONGO_URI);
console.log('Current Directory:', process.cwd());
