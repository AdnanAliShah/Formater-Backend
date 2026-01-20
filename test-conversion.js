const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const path = require('path');

async function testConversion() {
    const form = new FormData();
    form.append('file', fs.createReadStream(path.join(__dirname, 'test-image.svg')));
    form.append('format', 'png');

    try {
        console.log('Sending request to http://localhost:5000/api/image/convert...');
        const response = await axios.post('http://localhost:5000/api/image/convert', form, {
            headers: {
                ...form.getHeaders(),
            },
        });
        console.log('Response status:', response.status);
        console.log('Response data length:', response.data.length);
    } catch (error) {
        if (error.response) {
            console.error('Error response:', error.response.status, error.response.data);
        } else {
            console.error('Error:', error.message);
        }
    }
}

testConversion();
