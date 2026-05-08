const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

console.log(process.env.EMBEDDINGS_API_URL);
// process.env.* is available here and in any code you add below (e.g. process.env.EMBEDDINGS_API_URL)
