import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    className: { type: String, required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher' },
    maxMarks: { type: Number, default: 100 }
  },
  { timestamps: true }
);

export const Subject = mongoose.models.Subject || mongoose.model('Subject', subjectSchema);