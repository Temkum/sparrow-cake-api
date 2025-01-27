import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';

const form = new FormData();
form.append('image', fs.createReadStream('path/to/image.jpg'));

axios
  .post('http://localhost:5000/images/upload', form, {
    headers: {
      ...form.getHeaders(),
    },
  })
  .then((response) => console.log(response.data))
  .catch((error) => console.error(error));
