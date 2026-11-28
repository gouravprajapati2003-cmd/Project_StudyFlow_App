const { body } = require('express-validator')

// Register Validation
const registerValidator = [
  body('firstName')
    .trim()
    .notEmpty()
    .withMessage('First name is required')
    .isLength({ max: 50 })
    .withMessage('First name cannot exceed 50 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),

  body('password')
    .isString()
    .withMessage('Password must be a string')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long'),

  body('mobileNumber')
    .optional({ values: 'falsy' })
    .isMobilePhone('any')
    .withMessage('Please provide a valid mobile number')
]

module.exports = {
  registerValidator
}
