import mongoose from 'mongoose';

const academicYearSchema = new mongoose.Schema(
  {
    year: { 
      type: String, 
      required: [true, 'Academic year is required'],
      unique: true,
      trim: true,
      match: [/^\d{4}-\d{4}$/, 'Academic year should be in format YYYY-YYYY']
    },
    startDate: { 
      type: Date, 
      required: [true, 'Start date is required']
    },
    endDate: { 
      type: Date, 
      required: [true, 'End date is required']
    },
    isCurrent: { 
      type: Boolean, 
      default: false 
    },
    description: { 
      type: String,
      trim: true,
      maxlength: [200, 'Description cannot exceed 200 characters']
    },
    semesters: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Semester'
    }],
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
        enum: ['Exam', 'Result', 'Admission', 'Fee Payment', 'Other'],
        default: 'Other'
      },
      description: String
    }],
    isActive: { type: Boolean, default: true },
    status: { 
      type: String, 
      enum: ['Planning', 'Active', 'Completed', 'Archived'],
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

// Indexes for better query performance (year already has unique index)
academicYearSchema.index({ isCurrent: 1 });
academicYearSchema.index({ isActive: 1 });
academicYearSchema.index({ status: 1 });
academicYearSchema.index({ startDate: 1, endDate: 1 });

// Virtual for academic year info
academicYearSchema.virtual('academicYearInfo').get(function() {
  return `${this.year} (${this.status})`;
});

// Virtual for duration in days
academicYearSchema.virtual('duration').get(function() {
  if (!this.startDate || !this.endDate) return 0;
  const diffTime = Math.abs(this.endDate - this.startDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Pre-save middleware to ensure only one current academic year
academicYearSchema.pre('save', async function(next) {
  if (this.isCurrent) {
    await mongoose.model('AcademicYear').updateMany(
      { _id: { $ne: this._id } },
      { isCurrent: false }
    );
  }
  next();
});

// Method to get students count
academicYearSchema.methods.getStudentsCount = async function() {
  const Student = mongoose.model('Student');
  const count = await Student.countDocuments({
    academicYear: this._id,
    isActive: true
  });
  return count;
};

// Method to get teachers count
academicYearSchema.methods.getTeachersCount = async function() {
  const Teacher = mongoose.model('Teacher');
  const count = await Teacher.countDocuments({
    'classes.academicYear': this._id,
    isActive: true
  });
  return count;
};

// Method to get subjects count
academicYearSchema.methods.getSubjectsCount = async function() {
  const Subject = mongoose.model('Subject');
  const count = await Subject.countDocuments({
    academicYear: this._id,
    isActive: true
  });
  return count;
};

export const AcademicYear = mongoose.models.AcademicYear || mongoose.model('AcademicYear', academicYearSchema);
