import React, { useState } from "react";

function Register() {
  const [form, setForm] = useState({
    fullname: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "user", // default role
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    alert(
      `Registered as: ${form.role}\nFull Name: ${form.fullname}\nEmail: ${form.email}`
    );
    // 👉 Later, send this form data (including role) to backend or local storage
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
        <label htmlFor="fullname" className="form-label fw-bold">
          Full Name
        </label>
        <input
          type="text"
          id="fullname"
          name="fullname"
          value={form.fullname}
          onChange={handleChange}
          className="form-control"
          placeholder="Enter full name"
          required
        />
      </div>

      {/* Username */}
      <div className="mb-2">
        <label htmlFor="username" className="form-label fw-bold">
          Username
        </label>
        <input
          type="text"
          id="username"
          name="username"
          value={form.username}
          onChange={handleChange}
          className="form-control"
          placeholder="Choose a username"
          required
        />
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

      {/* Role Selection */}
      <div className="mb-2">
        <label htmlFor="role" className="form-label fw-bold">
          Register As
        </label>
        <select
          id="role"
          name="role"
          value={form.role}
          onChange={handleChange}
          className="form-select"
        >
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {/* Register Button */}
      <div className="d-grid mt-2">
        <button type="submit" className="btn btn-success fw-bold">
          Register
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
