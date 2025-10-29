import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    name: { 
      type: String, 
      required: [true, 'Subject name is required'],
      trim: true,
      maxlength: [100, 'Subject name cannot exceed 100 characters']
    },
    code: { 
      type: String, 
      required: [true, 'Subject code is required'], 
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9]+$/, 'Subject code should contain only uppercase letters and numbers']
    },
    description: { 
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters']
    },
    department: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Department',
      required: [true, 'Department is required']
    },
    className: { 
      type: String, 
      required: [true, 'Class is required'],
      trim: true
    },
    semester: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Semester',
      required: [true, 'Semester is required']
    },
    academicYear: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'AcademicYear',
      required: [true, 'Academic year is required']
    },
    teacher: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Teacher'
    },
    credits: { 
      type: Number, 
      required: [true, 'Credits are required'],
      min: [1, 'Credits must be at least 1'],
      max: [10, 'Credits cannot exceed 10']
    },
    maxMarks: { 
      type: Number, 
      default: 100,
      min: [1, 'Max marks must be at least 1'],
      max: [1000, 'Max marks cannot exceed 1000']
    },
    passingMarks: { 
      type: Number, 
      default: 40,
      min: [0, 'Passing marks cannot be negative'],
      max: [100, 'Passing marks cannot exceed 100']
    },
    examType: { 
      type: String,
      enum: ['Theory', 'Practical', 'Theory + Practical', 'Project', 'Assignment'],
      default: 'Theory'
    },
    isElective: { 
      type: Boolean, 
      default: false 
    },
    prerequisites: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject'
    }],
    objectives: [{
      type: String,
      trim: true
    }],
    syllabus: [{
      topic: { type: String, required: true },
      description: String,
      duration: Number // in hours
    }],
    assessmentPattern: {
      internal: { 
        type: Number, 
        default: 30,
        min: 0,
        max: 100
      },
      external: { 
        type: Number, 
        default: 70,
        min: 0,
        max: 100
      },
      assignments: { 
        type: Number, 
        default: 0,
        min: 0,
        max: 100
      },
      projects: { 
        type: Number, 
        default: 0,
        min: 0,
        max: 100
      }
    },
    isActive: { type: Boolean, default: true },
    status: { 
      type: String, 
      enum: ['Active', 'Inactive', 'Discontinued'],
      default: 'Active'
    },
    remarks: String
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Indexes for better query performance
subjectSchema.index({ code: 1 });
subjectSchema.index({ name: 1 });
subjectSchema.index({ department: 1 });
subjectSchema.index({ className: 1 });
subjectSchema.index({ semester: 1 });
subjectSchema.index({ academicYear: 1 });
subjectSchema.index({ teacher: 1 });
subjectSchema.index({ isActive: 1 });
subjectSchema.index({ status: 1 });

// Compound index for unique subject per department/class/semester
subjectSchema.index({ 
  department: 1, 
  className: 1, 
  semester: 1, 
  code: 1 
}, { unique: true });

// Virtual for full subject info
subjectSchema.virtual('subjectInfo').get(function() {
  return `${this.code} - ${this.name}`;
});

// Virtual for total assessment
subjectSchema.virtual('totalAssessment').get(function() {
  const pattern = this.assessmentPattern;
  return (pattern.internal || 0) + (pattern.external || 0) + 
         (pattern.assignments || 0) + (pattern.projects || 0);
});

// Method to get enrolled students count
subjectSchema.methods.getEnrolledStudentsCount = async function() {
  const Student = mongoose.model('Student');
  const count = await Student.countDocuments({
    className: this.className,
    department: this.department,
    semester: this.semester,
    academicYear: this.academicYear,
    isActive: true
  });
  return count;
};

// Method to get results count
subjectSchema.methods.getResultsCount = async function() {
  const Result = mongoose.model('Result');
  const count = await Result.countDocuments({
    subject: this._id
  });
  return count;
};

// Method to get average marks
subjectSchema.methods.getAverageMarks = async function() {
  const Result = mongoose.model('Result');
  const results = await Result.find({ subject: this._id });
  
  if (results.length === 0) return 0;
  
  const totalMarks = results.reduce((sum, result) => sum + result.marks, 0);
  return totalMarks / results.length;
};

// Method to get pass percentage
subjectSchema.methods.getPassPercentage = async function() {
  const Result = mongoose.model('Result');
  const results = await Result.find({ subject: this._id });
  
  if (results.length === 0) return 0;
  
  const passedCount = results.filter(result => result.marks >= this.passingMarks).length;
  return (passedCount / results.length) * 100;
};

export const Subject = mongoose.models.Subject || mongoose.model('Subject', subjectSchema);