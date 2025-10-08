import mongoose from 'mongoose';

const teacherSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    employeeId: { type: String, required: true, unique: true },
    subjects: [{ type: String, required: true }],
    classes: [{ 
      className: { type: String, required: true },
      section: { type: String }
    }]
  },
  { timestamps: true }
);

export const Teacher = mongoose.models.Teacher || mongoose.model('Teacher', teacherSchema);