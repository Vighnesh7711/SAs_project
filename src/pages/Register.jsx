import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authService } from "../services/api";
import { toast } from 'react-toastify';

function Register() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "student", // default role
    rollNumber: "",
    className: "",
    section: "",
    employeeId: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match!");
      return;
    }
    
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }
    
    // Validate role-specific fields
    if (form.role === 'student') {
      if (!form.rollNumber || !form.className) {
        toast.error("Roll number and class are required for student registration");
        return;
      }
    } else if (form.role === 'teacher') {
      if (!form.employeeId) {
        toast.error("Employee ID is required for teacher registration");
        return;
      }
    }
    
    setLoading(true);
    
    try {
      // Prepare data for registration
      const userData = {
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role
      };
      
      // Add role-specific fields
      if (form.role === 'student') {
        userData.rollNumber = form.rollNumber;
        userData.className = form.className;
        userData.section = form.section;
      } else if (form.role === 'teacher') {
        userData.employeeId = form.employeeId;
      }
      
      // Send registration request to backend
      const response = await authService.register(userData);
      
      toast.success("Registration successful! Please log in.");
      navigate("/login");
    } catch (error) {
      console.error("Registration error:", error);
      // Properly handle the error object
      const errorMessage = error.response?.data?.message || error.message || "Registration failed. Please try again.";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
      <div className="d-flex flex-column flex-md-row align-items-center justify-content-center w-100"style={{ backgroundColor: "#7d9dcdff"}}>
        {/* Left image */}
        <div className="d-none d-md-flex justify-content-center me-md-5">
          <img
            src={"imgs/login.jpg"}
            alt="login"
            className="img-fluid"
            style={{ maxHeight: "90vh", maxWidth: "50vw" }}
          />
        </div>
  {/* Centered Form Card */}
  <div
    className="card shadow-lg p-3 w-100"
    style={{ maxWidth: "450px", backgroundColor: "#ece1bdff" }} // smaller width and padding
  >
    <h3 className="text-center text-success mb-3">Register</h3>
    <form onSubmit={handleSubmit}>
      {/* Full Name */}
      <div className="mb-2">
        <label htmlFor="name" className="form-label fw-bold">
          Full Name
        </label>
        <input
          type="text"
          id="name"
          name="name"
          value={form.name}
          onChange={handleChange}
          className="form-control"
          placeholder="Enter full name"
          required
        />
      </div>

      {/* Role Selection */}
      <div className="mb-2">
        <label htmlFor="role" className="form-label fw-bold">
          Register as
        </label>
        <select
          id="role"
          name="role"
          value={form.role}
          onChange={handleChange}
          className="form-select"
          required
        >
          <option value="student">Student</option>
          <option value="teacher">Teacher</option>
        </select>
      </div>

      {/* Email */}
      <div className="mb-2">
        <label htmlFor="email" className="form-label fw-bold">
          Email
        </label>
        <input
          type="email"
          id="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          className="form-control"
          placeholder="Enter email"
          required
        />
      </div>

      {/* Password */}
      <div className="mb-2">
        <label htmlFor="password" className="form-label fw-bold">
          Password
        </label>
        <input
          type="password"
          id="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          className="form-control"
          placeholder="Enter password"
          required
        />
      </div>

      {/* Confirm Password */}
      <div className="mb-2">
        <label htmlFor="confirmPassword" className="form-label fw-bold">
          Confirm Password
        </label>
        <input
          type="password"
          id="confirmPassword"
          name="confirmPassword"
          value={form.confirmPassword}
          onChange={handleChange}
          className="form-control"
          placeholder="Re-enter password"
          required
        />
      </div>

      {/* Role-specific fields */}
      {form.role === 'student' && (
        <>
          {/* Roll Number */}
          <div className="mb-2">
            <label htmlFor="rollNumber" className="form-label fw-bold">
              Roll Number
            </label>
            <input
              type="text"
              id="rollNumber"
              name="rollNumber"
              value={form.rollNumber}
              onChange={handleChange}
              className="form-control"
              placeholder="Enter roll number"
              required
            />
          </div>

          {/* Class */}
          <div className="mb-2">
            <label htmlFor="className" className="form-label fw-bold">
              Class
            </label>
            <input
              type="text"
              id="className"
              name="className"
              value={form.className}
              onChange={handleChange}
              className="form-control"
              placeholder="Enter class (e.g. 10th, 12th)"
              required
            />
          </div>

          {/* Section */}
          <div className="mb-2">
            <label htmlFor="section" className="form-label fw-bold">
              Section
            </label>
            <input
              type="text"
              id="section"
              name="section"
              value={form.section}
              onChange={handleChange}
              className="form-control"
              placeholder="Enter section (optional)"
            />
          </div>
        </>
      )}

      {form.role === 'teacher' && (
        <>
          {/* Employee ID */}
          <div className="mb-2">
            <label htmlFor="employeeId" className="form-label fw-bold">
              Employee ID
            </label>
            <input
              type="text"
              id="employeeId"
              name="employeeId"
              value={form.employeeId}
              onChange={handleChange}
              className="form-control"
              placeholder="Enter employee ID"
              required
            />
          </div>
        </>
      )}

      {/* Register Button */}
      <div className="d-grid mt-2">
        <button 
          type="submit" 
          className="btn btn-success fw-bold" 
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
              Registering...
            </>
          ) : 'Register'}
        </button>
      </div>
    </form>

    {/* Login Link */}
    <p className="text-center mt-3 mb-0">
      Already have an account?{" "}
      <a href="#" className="text-decoration-none text-primary fw-bold">
        Login here
      </a>
    </p>
  </div>
</div>

  );
}

export default Register;
