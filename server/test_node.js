const axios = require('axios');

async function test() {
    try {
        const response = await axios({
            method: 'post',
            url: 'http://127.0.0.1:8080/v1/chat/completions',
            data: {
                model: 'Llama-3.2-3B-Instruct-Q4_K_M.gguf',
                messages: [{ role: 'user', content: 'hello' }],
                stream: true
            },
            responseType: 'stream'
        });

        response.data.on('data', chunk => process.stdout.write(chunk));
        response.data.on('end', () => console.log('\n[DONE]'));
    } catch (err) {
        if (err.response) {
            console.error('HTTP Error:', err.response.status, err.response.statusText);
            if (err.response.data && err.response.data.on) {
                err.response.data.on('data', chunk => console.error(chunk.toString()));
            }
        } else {
            console.error('Network Error:', err.message);
        }
    }
}
test();
