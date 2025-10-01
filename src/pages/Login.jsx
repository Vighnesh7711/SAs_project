import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { toast } from 'react-toastify';

function Login() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const navigate = useNavigate();
  const { login, resetPassword } = useAuth();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setForgotPasswordLoading(true);

    try {
      const result = await resetPassword(forgotPasswordEmail);
      if (result.success) {
        toast.success(result.message);
        setShowForgotPassword(false);
        setForgotPasswordEmail("");
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('An error occurred during password reset');
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await login(form.username, form.password);
      
      if (result.success) {
        toast.success(`Welcome back, ${result.user.name}!`);
        
        // Redirect based on role
        switch (result.user.role) {
          case 'admin':
            navigate("/admin/dashboard");
            break;
          case 'teacher':
            navigate("/teacher/dashboard");
            break;
          case 'student':
            navigate("/student/dashboard");
            break;
          default:
            navigate("/");
        }
      } else {
        toast.error(result.message || 'Login failed');
      }
    } catch (error) {
      toast.error('An error occurred during login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-fluid vh-100 d-flex justify-content-center align-items-center" style={{ backgroundColor: "#7d9dcdff" }}>
      <div className="d-flex flex-column flex-md-row align-items-center justify-content-center w-100">
        {/* Left image */}
        <div className="d-none d-md-flex justify-content-center me-md-5">
          <img
            src={"imgs/login.jpg"}
            alt="login"
            className="img-fluid"
            style={{ maxHeight: "90vh", maxWidth: "50vw" }}
          />
        </div>

        {/* Login form */}
        <div>
          <div
            className="card shadow-lg p-5"
            style={{ maxWidth: "500px", minWidth: "350px", backgroundColor: "#b8b5abff" }}
          >
            <h3 className="text-center text-primary mb-4" style={{ fontSize: "2rem" }}>Login</h3>
            <form onSubmit={handleSubmit}>
              {/* username */}
              <div className="mb-4">
                <label htmlFor="username" className="form-label fw-bold" style={{ fontSize: "1.1rem" }}>Username</label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  className="form-control form-control-lg"
                  placeholder="Enter username"
                  required
                />
              </div>

              {/* password */}
              <div className="mb-4">
                <label htmlFor="password" className="form-label fw-bold" style={{ fontSize: "1.1rem" }}>Password</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  className="form-control form-control-lg"
                  placeholder="Enter password"
                  required
                />
              </div>

              {/* Demo credentials info */}
              <div className="mb-4 p-3 bg-light rounded">
                <h6 className="text-primary mb-2">Demo Credentials:</h6>
                <small className="text-muted">
                  <strong>Admin:</strong> admin / admin123<br/>
                  <strong>Teacher:</strong> teacher1 / teacher123<br/>
                  <strong>Student:</strong> student1 / student123
                </small>
              </div>

              <div className="d-flex justify-content-between align-items-center mb-4">
                <button 
                  type="button" 
                  className="btn btn-link small text-primary text-decoration-none p-0"
                  onClick={() => setShowForgotPassword(true)}
                >
                  Forgot Password?
                </button>
              </div>

              <div className="d-grid">
                <button 
                  type="submit" 
                  className="btn btn-primary btn-lg fw-bold"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Logging in...
                    </>
                  ) : (
                    'Login'
                  )}
                </button>
              </div>
            </form>

            <p className="text-center mt-4 mb-0" style={{ fontSize: "1rem" }}>
              Don't have an account?{" "}
              <Link to="/register" className="text-decoration-none text-success fw-bold">Click here</Link>
            </p>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Reset Password</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowForgotPassword(false)}
                ></button>
              </div>
              <form onSubmit={handleForgotPassword}>
                <div className="modal-body">
                  <p>Enter your email address and we'll send you a link to reset your password.</p>
                  <div className="mb-3">
                    <label htmlFor="resetEmail" className="form-label">Email Address</label>
                    <input
                      type="email"
                      className="form-control"
                      id="resetEmail"
                      value={forgotPasswordEmail}
                      onChange={(e) => setForgotPasswordEmail(e.target.value)}
                      placeholder="Enter your email"
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => setShowForgotPassword(false)}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    disabled={forgotPasswordLoading}
                  >
                    {forgotPasswordLoading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Sending...
                      </>
                    ) : (
                      'Send Reset Link'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;
