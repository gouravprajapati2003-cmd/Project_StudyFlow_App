const multer = require('multer')

const storage = multer.memoryStorage()

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp']

const fileFilter = (req, file, cb) => {
  const extension = file.originalname
    .toLowerCase()
    .slice(file.originalname.lastIndexOf('.'))

  if (
    allowedTypes.includes(file.mimetype) &&
    allowedExtensions.includes(extension)
  ) {
    return cb(null, true)
  }

  return cb(new Error('Only JPG, PNG and WEBP images are allowed'))
}

const upload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 10,
    parts: 11
  },

  fileFilter
})

module.exports = upload
