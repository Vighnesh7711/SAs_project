import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema(
  {
    user: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: [true, 'User reference is required'],
      unique: true
    },
    rollNumber: { 
      type: String, 
      required: [true, 'Roll number is required'], 
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9]+$/, 'Roll number should contain only uppercase letters and numbers']
    },
    admissionNumber: { 
      type: String, 
      unique: true,
      sparse: true,
      trim: true
    },
    className: { 
      type: String, 
      required: [true, 'Class is required'],
      trim: true
    },
    section: { 
      type: String,
      trim: true,
      uppercase: true
    },
    department: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Department',
      required: [true, 'Department is required']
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
    dateOfBirth: { 
      type: Date,
      validate: {
        validator: function(date) {
          return date < new Date();
        },
        message: 'Date of birth must be in the past'
      }
    },
    gender: { 
      type: String, 
      enum: ['Male', 'Female', 'Other'],
      required: [true, 'Gender is required']
    },
    bloodGroup: { 
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    },
    fatherName: { 
      type: String,
      trim: true,
      maxlength: [50, 'Father name cannot exceed 50 characters']
    },
    motherName: { 
      type: String,
      trim: true,
      maxlength: [50, 'Mother name cannot exceed 50 characters']
    },
    guardianContact: { 
      type: String,
      match: [/^\+?[\d\s-()]+$/, 'Please enter a valid contact number']
    },
    emergencyContact: { 
      type: String,
      match: [/^\+?[\d\s-()]+$/, 'Please enter a valid emergency contact number']
    },
    isActive: { type: Boolean, default: true },
    admissionDate: { type: Date, default: Date.now },
    graduationDate: Date,
    cgpa: { type: Number, min: 0, max: 10, default: 0 },
    sgpa: { type: Number, min: 0, max: 10, default: 0 },
    totalCredits: { type: Number, default: 0 },
    completedCredits: { type: Number, default: 0 },
    attendance: { 
      type: Number, 
      min: 0, 
      max: 100, 
      default: 0 
    },
    status: { 
      type: String, 
      enum: ['Active', 'Inactive', 'Graduated', 'Suspended', 'Dropped'],
      default: 'Active'
    },
    remarks: String,
    documents: [{
      type: { type: String, required: true },
      url: { type: String, required: true },
      uploadedAt: { type: Date, default: Date.now }
    }]
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Indexes for better query performance (rollNumber and admissionNumber already have unique indexes)
studentSchema.index({ className: 1, section: 1 });
studentSchema.index({ department: 1 });
studentSchema.index({ academicYear: 1, semester: 1 });
studentSchema.index({ isActive: 1 });
studentSchema.index({ status: 1 });

// Virtual for full student info
studentSchema.virtual('studentInfo').get(function() {
  return `${this.rollNumber} - ${this.user?.name || 'Unknown'}`;
});

// Virtual for age calculation
studentSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});

// Method to calculate CGPA
studentSchema.methods.calculateCGPA = async function() {
  const Result = mongoose.model('Result');
  const results = await Result.find({ student: this._id }).populate('subject');
  
  if (results.length === 0) return 0;
  
  let totalCredits = 0;
  let totalGradePoints = 0;
  
  results.forEach(result => {
    const credits = result.subject?.credits || 1;
    const gradePoints = this.getGradePoints(result.marks);
    totalCredits += credits;
    totalGradePoints += gradePoints * credits;
  });
  
  return totalCredits > 0 ? totalGradePoints / totalCredits : 0;
};

// Method to get grade points from marks
studentSchema.methods.getGradePoints = function(marks) {
  if (marks >= 90) return 10;
  if (marks >= 80) return 9;
  if (marks >= 70) return 8;
  if (marks >= 60) return 7;
  if (marks >= 50) return 6;
  if (marks >= 45) return 5;
  if (marks >= 40) return 4;
  return 0;
};

// Method to get grade from marks
studentSchema.methods.getGrade = function(marks) {
  if (marks >= 90) return 'A+';
  if (marks >= 80) return 'A';
  if (marks >= 70) return 'B+';
  if (marks >= 60) return 'B';
  if (marks >= 50) return 'C+';
  if (marks >= 45) return 'C';
  if (marks >= 40) return 'D';
  return 'F';
};

export const Student = mongoose.models.Student || mongoose.model('Student', studentSchema);



