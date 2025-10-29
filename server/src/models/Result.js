import mongoose from 'mongoose';

const resultSchema = new mongoose.Schema(
  {
    student: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Student', 
      required: [true, 'Student is required']
    },
    subject: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Subject', 
      required: [true, 'Subject is required']
    },
    academicYear: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'AcademicYear',
      required: [true, 'Academic year is required']
    },
    semester: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Semester',
      required: [true, 'Semester is required']
    },
    examType: { 
      type: String, 
      required: [true, 'Exam type is required'], 
      enum: ['Midterm', 'Final', 'Assignment', 'Project', 'Practical', 'Internal', 'External']
    },
    marks: { 
      type: Number, 
      required: [true, 'Marks are required'],
      min: [0, 'Marks cannot be negative'],
      max: [1000, 'Marks cannot exceed 1000']
    },
    maxMarks: { 
      type: Number, 
      required: [true, 'Maximum marks are required'],
      min: [1, 'Maximum marks must be at least 1'],
      max: [1000, 'Maximum marks cannot exceed 1000']
    },
    grade: { 
      type: String,
      enum: ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F', 'I', 'W'],
      default: 'F'
    },
    gradePoints: { 
      type: Number,
      min: 0,
      max: 10,
      default: 0
    },
    isPass: { 
      type: Boolean, 
      default: false
    },
    attendance: { 
      type: Number,
      min: 0,
      max: 100,
      default: 100
    },
    remarks: String,
    enteredBy: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Teacher',
      required: [true, 'Entered by teacher is required']
    },
    verifiedBy: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Teacher'
    },
    isVerified: { 
      type: Boolean, 
      default: false
    },
    verificationDate: Date,
    status: { 
      type: String, 
      enum: ['Draft', 'Submitted', 'Verified', 'Published', 'Rejected'],
      default: 'Draft'
    },
    publishedDate: Date,
    publishedBy: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User'
    },
    revaluationRequested: { 
      type: Boolean, 
      default: false
    },
    revaluationMarks: Number,
    revaluationGrade: String,
    revaluationGradePoints: Number,
    revaluationDate: Date,
    revaluationBy: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Teacher'
    },
    supplementaryExam: {
      isRequired: { type: Boolean, default: false },
      marks: Number,
      grade: String,
      gradePoints: Number,
      examDate: Date,
      enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher' }
    },
    metadata: {
      ipAddress: String,
      userAgent: String,
      deviceInfo: String
    }
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Compound index to ensure a student doesn't have duplicate results for the same subject/exam/semester
resultSchema.index({ 
  student: 1, 
  subject: 1, 
  examType: 1, 
  semester: 1 
}, { unique: true });

// Additional indexes for better query performance
resultSchema.index({ student: 1 });
resultSchema.index({ subject: 1 });
resultSchema.index({ academicYear: 1 });
resultSchema.index({ semester: 1 });
resultSchema.index({ examType: 1 });
resultSchema.index({ enteredBy: 1 });
resultSchema.index({ status: 1 });
resultSchema.index({ isVerified: 1 });
resultSchema.index({ publishedDate: 1 });

// Virtual for percentage
resultSchema.virtual('percentage').get(function() {
  if (this.maxMarks === 0) return 0;
  return (this.marks / this.maxMarks) * 100;
});

// Virtual for result status
resultSchema.virtual('resultStatus').get(function() {
  if (this.status === 'Published') return 'Published';
  if (this.status === 'Verified') return 'Verified';
  if (this.status === 'Submitted') return 'Submitted';
  return 'Draft';
});

// Pre-save middleware to calculate grade and grade points
resultSchema.pre('save', function(next) {
  if (this.isModified('marks') || this.isModified('maxMarks')) {
    this.percentage = (this.marks / this.maxMarks) * 100;
    this.grade = this.calculateGrade(this.percentage);
    this.gradePoints = this.calculateGradePoints(this.percentage);
    this.isPass = this.percentage >= 40; // Assuming 40% is passing
  }
  next();
});

// Method to calculate grade from percentage
resultSchema.methods.calculateGrade = function(percentage) {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C+';
  if (percentage >= 45) return 'C';
  if (percentage >= 40) return 'D';
  return 'F';
};

// Method to calculate grade points from percentage
resultSchema.methods.calculateGradePoints = function(percentage) {
  if (percentage >= 90) return 10;
  if (percentage >= 80) return 9;
  if (percentage >= 70) return 8;
  if (percentage >= 60) return 7;
  if (percentage >= 50) return 6;
  if (percentage >= 45) return 5;
  if (percentage >= 40) return 4;
  return 0;
};

// Method to get student's semester GPA
resultSchema.statics.getSemesterGPA = async function(studentId, semesterId) {
  const results = await this.find({ 
    student: studentId, 
    semester: semesterId,
    status: 'Published'
  }).populate('subject');
  
  if (results.length === 0) return 0;
  
  let totalCredits = 0;
  let totalGradePoints = 0;
  
  results.forEach(result => {
    const credits = result.subject?.credits || 1;
    totalCredits += credits;
    totalGradePoints += result.gradePoints * credits;
  });
  
  return totalCredits > 0 ? totalGradePoints / totalCredits : 0;
};

// Method to get student's CGPA
resultSchema.statics.getCGPA = async function(studentId) {
  const results = await this.find({ 
    student: studentId,
    status: 'Published'
  }).populate('subject');
  
  if (results.length === 0) return 0;
  
  let totalCredits = 0;
  let totalGradePoints = 0;
  
  results.forEach(result => {
    const credits = result.subject?.credits || 1;
    totalCredits += credits;
    totalGradePoints += result.gradePoints * credits;
  });
  
  return totalCredits > 0 ? totalGradePoints / totalCredits : 0;
};

// Method to get class statistics
resultSchema.statics.getClassStatistics = async function(subjectId, semesterId) {
  const results = await this.find({ 
    subject: subjectId, 
    semester: semesterId,
    status: 'Published'
  });
  
  if (results.length === 0) {
    return {
      totalStudents: 0,
      averageMarks: 0,
      passPercentage: 0,
      gradeDistribution: {},
      topPerformers: []
    };
  }
  
  const totalStudents = results.length;
  const totalMarks = results.reduce((sum, result) => sum + result.marks, 0);
  const averageMarks = totalMarks / totalStudents;
  
  const passedCount = results.filter(result => result.isPass).length;
  const passPercentage = (passedCount / totalStudents) * 100;
  
  const gradeDistribution = {};
  results.forEach(result => {
    gradeDistribution[result.grade] = (gradeDistribution[result.grade] || 0) + 1;
  });
  
  const topPerformers = results
    .sort((a, b) => b.marks - a.marks)
    .slice(0, 5)
    .map(result => ({
      student: result.student,
      marks: result.marks,
      grade: result.grade
    }));
  
  return {
    totalStudents,
    averageMarks: Math.round(averageMarks * 100) / 100,
    passPercentage: Math.round(passPercentage * 100) / 100,
    gradeDistribution,
    topPerformers
  };
};

export const Result = mongoose.models.Result || mongoose.model('Result', resultSchema);