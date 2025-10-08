import mongoose from 'mongoose';

const resultSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    marks: { type: Number, required: true },
    examType: { type: String, required: true, enum: ['Midterm', 'Final', 'Assignment'] },
    academicYear: { type: String, required: true },
    semester: { type: String, required: true }
  },
  { timestamps: true }
);

// Compound index to ensure a student doesn't have duplicate results for the same subject/exam/semester
resultSchema.index({ student: 1, subject: 1, examType: 1, semester: 1 }, { unique: true });

export const Result = mongoose.models.Result || mongoose.model('Result', resultSchema);