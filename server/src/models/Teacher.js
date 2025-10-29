import mongoose from 'mongoose';

const teacherSchema = new mongoose.Schema(
  {
    user: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: [true, 'User reference is required'],
      unique: true
    },
    employeeId: { 
      type: String, 
      required: [true, 'Employee ID is required'], 
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9]+$/, 'Employee ID should contain only uppercase letters and numbers']
    },
    department: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Department',
      required: [true, 'Department is required']
    },
    designation: { 
      type: String,
      enum: ['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Senior Lecturer'],
      required: [true, 'Designation is required']
    },
    qualification: { 
      type: String,
      required: [true, 'Qualification is required'],
      trim: true
    },
    specialization: [{
      type: String,
      trim: true
    }],
    experience: { 
      type: Number,
      min: 0,
      default: 0
    },
    subjects: [{ 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Subject'
    }],
    classes: [{ 
      className: { 
        type: String, 
        required: true,
        trim: true
      },
      section: { 
        type: String,
        trim: true,
        uppercase: true
      },
      academicYear: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'AcademicYear'
      },
      semester: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Semester'
      }
    }],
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
    joiningDate: { 
      type: Date, 
      default: Date.now,
      validate: {
        validator: function(date) {
          return date <= new Date();
        },
        message: 'Joining date cannot be in the future'
      }
    },
    salary: { 
      type: Number,
      min: 0
    },
    isActive: { type: Boolean, default: true },
    status: { 
      type: String, 
      enum: ['Active', 'Inactive', 'On Leave', 'Retired', 'Resigned'],
      default: 'Active'
    },
    officeLocation: String,
    officeHours: {
      start: String,
      end: String,
      days: [String]
    },
    emergencyContact: { 
      type: String,
      match: [/^\+?[\d\s-()]+$/, 'Please enter a valid emergency contact number']
    },
    documents: [{
      type: { type: String, required: true },
      url: { type: String, required: true },
      uploadedAt: { type: Date, default: Date.now }
    }],
    permissions: {
      canEnterMarks: { type: Boolean, default: true },
      canModifyMarks: { type: Boolean, default: false },
      canViewAllResults: { type: Boolean, default: false },
      canGenerateReports: { type: Boolean, default: true }
    },
    remarks: String
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Indexes for better query performance (employeeId already has unique index)
teacherSchema.index({ department: 1 });
teacherSchema.index({ designation: 1 });
teacherSchema.index({ isActive: 1 });
teacherSchema.index({ status: 1 });

// Virtual for full teacher info
teacherSchema.virtual('teacherInfo').get(function() {
  return `${this.employeeId} - ${this.user?.name || 'Unknown'}`;
});

// Virtual for age calculation
teacherSchema.virtual('age').get(function() {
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

// Method to get assigned students count
teacherSchema.methods.getAssignedStudentsCount = async function() {
  const Student = mongoose.model('Student');
  const count = await Student.countDocuments({
    className: { $in: this.classes.map(c => c.className) },
    isActive: true
  });
  return count;
};

// Method to get recent results count
teacherSchema.methods.getRecentResultsCount = async function(days = 30) {
  const Result = mongoose.model('Result');
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const count = await Result.countDocuments({
    subject: { $in: this.subjects },
    createdAt: { $gte: startDate }
  });
  return count;
};

export const Teacher = mongoose.models.Teacher || mongoose.model('Teacher', teacherSchema);