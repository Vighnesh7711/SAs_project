import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'teacher', 'student'], required: true },
    name: { type: String, required: true },
  },
  { timestamps: true }
);

userSchema.methods.verifyPassword = async function verifyPassword(plainTextPassword) {
  return bcrypt.compare(plainTextPassword, this.passwordHash);
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);



