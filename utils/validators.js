const { body, validationResult } = require("express-validator");

exports.registerValidation = [
  body("email").isEmail().withMessage("Invalid email address"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  body("firstName").notEmpty().withMessage("First name is required"),
  body("lastName").notEmpty().withMessage("Last name is required"),
  body("dateOfBirth").isDate().withMessage("Invalid date of birth"),
  body("gender").isIn(["male", "female"]).withMessage("Invalid gender"),
  body("phone").notEmpty().withMessage("Phone number is required"),
];

exports.loginValidation = [
  body("email").isEmail().withMessage("Invalid email address"),
  body("password").notEmpty().withMessage("Password is required"),
];

exports.screeningValidation = [
  body("type")
    .isIn([
      "cardiovascular",
      "diabetes",
      "cervical_cancer",
      "breast_cancer",
      "tuberculosis",
    ])
    .withMessage("Invalid screening type"),
  body("answers").isObject().withMessage("Answers must be an object"),
];

exports.diabetesEntryValidation = [
  body("date").isDate().withMessage("Invalid date"),
  body("glucoseReadings")
    .optional()
    .isArray()
    .withMessage("Glucose readings must be an array"),
];

exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};
