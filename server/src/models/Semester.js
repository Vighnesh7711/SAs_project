import mongoose from 'mongoose';

const semesterSchema = new mongoose.Schema(
  {
    name: { 
      type: String, 
      required: [true, 'Semester name is required'],
      trim: true,
      maxlength: [50, 'Semester name cannot exceed 50 characters']
    },
    number: { 
      type: Number, 
      required: [true, 'Semester number is required'],
      min: [1, 'Semester number must be at least 1'],
      max: [20, 'Semester number cannot exceed 20']
    },
    academicYear: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'AcademicYear',
      required: [true, 'Academic year is required']
    },
    startDate: { 
      type: Date, 
      required: [true, 'Start date is required']
    },
    endDate: { 
      type: Date, 
      required: [true, 'End date is required']
    },
    examStartDate: Date,
    examEndDate: Date,
    resultDeclarationDate: Date,
    isCurrent: { 
      type: Boolean, 
      default: false 
    },
    description: { 
      type: String,
      trim: true,
      maxlength: [200, 'Description cannot exceed 200 characters']
    },
    subjects: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject'
    }],
    credits: { 
      type: Number,
      min: 0,
      max: 50,
      default: 0
    },
    maxCredits: { 
      type: Number,
      min: 1,
      max: 50,
      default: 24
    },
    minCredits: { 
      type: Number,
      min: 1,
      max: 50,
      default: 18
    },
    attendanceRequired: { 
      type: Number,
      min: 0,
      max: 100,
      default: 75
    },
    holidays: [{
      name: { type: String, required: true },
      startDate: { type: Date, required: true },
      endDate: { type: Date, required: true },
      type: { 
        type: String, 
        enum: ['National Holiday', 'Religious Holiday', 'Academic Holiday', 'Exam Holiday'],
        default: 'Academic Holiday'
      }
    }],
    importantDates: [{
      name: { type: String, required: true },
      date: { type: Date, required: true },
      type: { 
        type: String, 
        enum: ['Exam', 'Result', 'Assignment', 'Project', 'Other'],
        default: 'Other'
      },
      description: String
    }],
    isActive: { type: Boolean, default: true },
    status: { 
      type: String, 
      enum: ['Planning', 'Active', 'Exam Period', 'Result Published', 'Completed', 'Archived'],
      default: 'Planning'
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
semesterSchema.index({ name: 1 });
semesterSchema.index({ number: 1 });
semesterSchema.index({ academicYear: 1 });
semesterSchema.index({ isCurrent: 1 });
semesterSchema.index({ isActive: 1 });
semesterSchema.index({ status: 1 });

// Compound index for unique semester per academic year
semesterSchema.index({ 
  academicYear: 1, 
  number: 1 
}, { unique: true });

// Virtual for semester info
semesterSchema.virtual('semesterInfo').get(function() {
  return `${this.name} (${this.status})`;
});

// Virtual for duration in days
semesterSchema.virtual('duration').get(function() {
  if (!this.startDate || !this.endDate) return 0;
  const diffTime = Math.abs(this.endDate - this.startDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for working days
semesterSchema.virtual('workingDays').get(function() {
  if (!this.startDate || !this.endDate) return 0;
  const start = new Date(this.startDate);
  const end = new Date(this.endDate);
  let workingDays = 0;
  
  // Subtract holidays
  const holidayDays = this.holidays.reduce((total, holiday) => {
    const holidayStart = new Date(holiday.startDate);
    const holidayEnd = new Date(holiday.endDate);
    const diffTime = Math.abs(holidayEnd - holidayStart);
    return total + Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  }, 0);
  
  // Calculate total days
  const diffTime = Math.abs(end - start);
  const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  
  // Approximate working days (excluding weekends)
  workingDays = Math.floor(totalDays * 5 / 7) - holidayDays;
  
  return Math.max(0, workingDays);
});

// Pre-save middleware to ensure only one current semester per academic year
semesterSchema.pre('save', async function(next) {
  if (this.isCurrent) {
    await mongoose.model('Semester').updateMany(
      { 
        _id: { $ne: this._id },
        academicYear: this.academicYear
      },
      { isCurrent: false }
    );
  }
  next();
});

// Method to get students count
semesterSchema.methods.getStudentsCount = async function() {
  const Student = mongoose.model('Student');
  const count = await Student.countDocuments({
    semester: this._id,
    isActive: true
  });
  return count;
};

// Method to get subjects count
semesterSchema.methods.getSubjectsCount = async function() {
  const Subject = mongoose.model('Subject');
  const count = await Subject.countDocuments({
    semester: this._id,
    isActive: true
  });
  return count;
};

// Method to get results count
semesterSchema.methods.getResultsCount = async function() {
  const Result = mongoose.model('Result');
  const count = await Result.countDocuments({
    semester: this._id
  });
  return count;
};

// Method to get average performance
semesterSchema.methods.getAveragePerformance = async function() {
  const Result = mongoose.model('Result');
  const results = await Result.find({ 
    semester: this._id,
    status: 'Published'
  });
  
  if (results.length === 0) return 0;
  
  const totalMarks = results.reduce((sum, result) => sum + result.marks, 0);
  const totalMaxMarks = results.reduce((sum, result) => sum + result.maxMarks, 0);
  
  return totalMaxMarks > 0 ? (totalMarks / totalMaxMarks) * 100 : 0;
};

export const Semester = mongoose.models.Semester || mongoose.model('Semester', semesterSchema);


