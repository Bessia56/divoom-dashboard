const path = require('path');
const { randomUUID } = require('crypto');

const multer = require('multer');
const { getUploadedAssetUrl } = require('../services/public-url.service');

const uploadDirectory = path.join(__dirname, '../public/uploads');

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const filename = `${randomUUID()}${extension}`;

    callback(null, filename);
  },
});

const upload = multer({
  storage,

  limits: {
    fileSize: 10 * 1024 * 1024,
  },

  fileFilter: (req, file, callback) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error('Разрешены только JPG, PNG и WEBP изображения');

      error.status = 400;

      return callback(error);
    }

    callback(null, true);
  },
});

function uploadImageController(req, res) {
  if (!req.file) {
    return res.status(400).json({
      error: 'Изображение не выбрано',
    });
  }

  const imageUrl = getUploadedAssetUrl(req.file.filename);

  res.status(201).json({
    message: 'Изображение успешно загружено',
    url: imageUrl,
  });
}

module.exports = {
  upload,
  uploadImageController,
};
