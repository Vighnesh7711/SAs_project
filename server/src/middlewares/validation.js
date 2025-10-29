import { body, param, query, validationResult } from 'express-validator';

// Validation middleware
export const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// User validation rules
export const validateUserRegistration = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-zA-Z])(?=.*\d)/)
    .withMessage('Password must be at least 8 characters long and contain at least one letter and one number'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('role')
    .isIn(['student', 'teacher'])
    .withMessage('Role must be either student or teacher'),
  validateRequest
];

export const validateUserLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  validateRequest
];

export const validatePasswordChange = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-zA-Z])(?=.*\d)/)
    .withMessage('New password must be at least 8 characters long and contain at least one letter and one number'),
  validateRequest
];

// Student validation rules
export const validateStudentCreation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-zA-Z])(?=.*\d)/)
    .withMessage('Password must be at least 8 characters long and contain at least one letter and one number'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('rollNumber')
    .trim()
    .matches(/^[A-Z0-9]+$/)
    .withMessage('Roll number should contain only uppercase letters and numbers'),
  body('className')
    .trim()
    .notEmpty()
    .withMessage('Class name is required'),
  body('department')
    .isMongoId()
    .withMessage('Valid department ID is required'),
  body('academicYear')
    .isMongoId()
    .withMessage('Valid academic year ID is required'),
  body('semester')
    .isMongoId()
    .withMessage('Valid semester ID is required'),
  body('gender')
    .isIn(['Male', 'Female', 'Other'])
    .withMessage('Gender must be Male, Female, or Other'),
  validateRequest
];

// Teacher validation rules
export const validateTeacherCreation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-zA-Z])(?=.*\d)/)
    .withMessage('Password must be at least 8 characters long and contain at least one letter and one number'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('employeeId')
    .trim()
    .matches(/^[A-Z0-9]+$/)
    .withMessage('Employee ID should contain only uppercase letters and numbers'),
  body('department')
    .isMongoId()
    .withMessage('Valid department ID is required'),
  body('designation')
    .isIn(['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Senior Lecturer'])
    .withMessage('Invalid designation'),
  body('qualification')
    .trim()
    .notEmpty()
    .withMessage('Qualification is required'),
  body('gender')
    .isIn(['Male', 'Female', 'Other'])
    .withMessage('Gender must be Male, Female, or Other'),
  validateRequest
];

// Subject validation rules
export const validateSubjectCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Subject name must be between 2 and 100 characters'),
  body('code')
    .trim()
    .matches(/^[A-Z0-9]+$/)
    .withMessage('Subject code should contain only uppercase letters and numbers'),
  body('department')
    .isMongoId()
    .withMessage('Valid department ID is required'),
  body('className')
    .trim()
    .notEmpty()
    .withMessage('Class name is required'),
  body('semester')
    .isMongoId()
    .withMessage('Valid semester ID is required'),
  body('academicYear')
    .isMongoId()
    .withMessage('Valid academic year ID is required'),
  body('credits')
    .isInt({ min: 1, max: 10 })
    .withMessage('Credits must be between 1 and 10'),
  body('maxMarks')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Maximum marks must be between 1 and 1000'),
  body('passingMarks')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Passing marks must be between 0 and 100'),
  body('examType')
    .optional()
    .isIn(['Theory', 'Practical', 'Theory + Practical', 'Project', 'Assignment'])
    .withMessage('Invalid exam type'),
  validateRequest
];

// Result validation rules
export const validateResultCreation = [
  body('studentId')
    .isMongoId()
    .withMessage('Valid student ID is required'),
  body('subjectId')
    .isMongoId()
    .withMessage('Valid subject ID is required'),
  body('academicYear')
    .isMongoId()
    .withMessage('Valid academic year ID is required'),
  body('semester')
    .isMongoId()
    .withMessage('Valid semester ID is required'),
  body('examType')
    .isIn(['Midterm', 'Final', 'Assignment', 'Project', 'Practical', 'Internal', 'External'])
    .withMessage('Invalid exam type'),
  body('marks')
    .isFloat({ min: 0, max: 1000 })
    .withMessage('Marks must be between 0 and 1000'),
  body('maxMarks')
    .optional()
    .isFloat({ min: 1, max: 1000 })
    .withMessage('Maximum marks must be between 1 and 1000'),
  body('attendance')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Attendance must be between 0 and 100'),
  validateRequest
];

// Department validation rules
export const validateDepartmentCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Department name must be between 2 and 100 characters'),
  body('code')
    .trim()
    .matches(/^[A-Z0-9]+$/)
    .withMessage('Department code should contain only uppercase letters and numbers'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  validateRequest
];

// Academic year validation rules
export const validateAcademicYearCreation = [
  body('year')
    .matches(/^\d{4}-\d{4}$/)
    .withMessage('Year must be in format YYYY-YYYY'),
  body('startDate')
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  body('endDate')
    .isISO8601()
    .withMessage('End date must be a valid date'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Description cannot exceed 200 characters'),
  validateRequest
];

// Semester validation rules
export const validateSemesterCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Semester name must be between 2 and 50 characters'),
  body('number')
    .isInt({ min: 1, max: 20 })
    .withMessage('Semester number must be between 1 and 20'),
  body('academicYear')
    .isMongoId()
    .withMessage('Valid academic year ID is required'),
  body('startDate')
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  body('endDate')
    .isISO8601()
    .withMessage('End date must be a valid date'),
  body('credits')
    .optional()
    .isInt({ min: 0, max: 50 })
    .withMessage('Credits must be between 0 and 50'),
  body('maxCredits')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Maximum credits must be between 1 and 50'),
  body('minCredits')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Minimum credits must be between 1 and 50'),
  body('attendanceRequired')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Attendance required must be between 0 and 100'),
  validateRequest
];

// Pagination validation
export const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('sortBy')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Sort field cannot be empty'),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),
  validateRequest
];

// MongoDB ObjectId validation
export const validateObjectId = (paramName) => [
  param(paramName)
    .isMongoId()
    .withMessage(`Valid ${paramName} is required`),
  validateRequest
];

// Bulk operations validation
export const validateBulkResults = [
  body('results')
    .isArray({ min: 1 })
    .withMessage('Results array is required and must not be empty'),
  body('results.*.studentId')
    .isMongoId()
    .withMessage('Valid student ID is required for each result'),
  body('results.*.subjectId')
    .isMongoId()
    .withMessage('Valid subject ID is required for each result'),
  body('results.*.marks')
    .isFloat({ min: 0, max: 1000 })
    .withMessage('Marks must be between 0 and 1000 for each result'),
  validateRequest
];


