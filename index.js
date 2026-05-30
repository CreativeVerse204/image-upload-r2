require('dotenv').config();

const express = require('express');
const multer = require('multer');
const cors = require('cors');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

const app = express();
app.use(cors());

const upload = multer({ storage: multer.memoryStorage() });

const r2 = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

app.post('/upload', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file received' });
    }

    const originalName = req.file.originalname || 'file';
    const safeName = originalName.replace(/\s+/g, '-');
    const key = `${Date.now()}-${safeName}`;

    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: key,
      Body: req.file.buffer,
      ContentType: req.file.mimetype || 'application/octet-stream',
    });

    await r2.send(command);


    return res.status(200).json({
      success: true,
      key,
      fileUrl: `https://cdn.pixelvaultcloud.com/${key}`
    });
  } catch (error) {
    console.error('Upload failed:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Upload failed',
    });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});