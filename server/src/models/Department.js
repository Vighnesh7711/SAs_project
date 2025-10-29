import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: { 
      type: String, 
      required: [true, 'Department name is required'],
      unique: true,
      trim: true,
      maxlength: [100, 'Department name cannot exceed 100 characters']
    },
    code: { 
      type: String, 
      required: [true, 'Department code is required'], 
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9]+$/, 'Department code should contain only uppercase letters and numbers']
    },
    description: { 
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters']
    },
    headOfDepartment: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Teacher'
    },
    establishedDate: { 
      type: Date,
      default: Date.now
    },
    location: {
      building: String,
      floor: String,
      room: String
    },
    contactInfo: {
      phone: {
        type: String,
        match: [/^\+?[\d\s-()]+$/, 'Please enter a valid phone number']
      },
      email: {
        type: String,
        match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
      },
      website: String
    },
    programs: [{
      name: { type: String, required: true },
      duration: { type: Number, required: true }, // in years
      degree: { type: String, required: true },
      isActive: { type: Boolean, default: true }
    }],
    facilities: [{
      name: String,
      description: String,
      capacity: Number
    }],
    isActive: { type: Boolean, default: true },
    status: { 
      type: String, 
      enum: ['Active', 'Inactive', 'Under Review'],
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

// Indexes for better query performance (name and code already have unique indexes)
departmentSchema.index({ isActive: 1 });
departmentSchema.index({ status: 1 });

// Virtual for department info
departmentSchema.virtual('departmentInfo').get(function() {
  return `${this.code} - ${this.name}`;
});

// Method to get teachers count
departmentSchema.methods.getTeachersCount = async function() {
  const Teacher = mongoose.model('Teacher');
  const count = await Teacher.countDocuments({
    department: this._id,
    isActive: true
  });
  return count;
};

// Method to get students count
departmentSchema.methods.getStudentsCount = async function() {
  const Student = mongoose.model('Student');
  const count = await Student.countDocuments({
    department: this._id,
    isActive: true
  });
  return count;
};

// Method to get subjects count
departmentSchema.methods.getSubjectsCount = async function() {
  const Subject = mongoose.model('Subject');
  const count = await Subject.countDocuments({
    department: this._id,
    isActive: true
  });
  return count;
};

export const Department = mongoose.models.Department || mongoose.model('Department', departmentSchema);
