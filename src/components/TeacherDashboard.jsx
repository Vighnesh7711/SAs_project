import React from "react";
import { useNavigate, Outlet } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

function TeacherDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Logout → back to login page
  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Go to a specific nested page
  const goToPage = (path) => {
    navigate(`/teacher/dashboard/${path}`);
  };

  return (
    <div style={{ padding: "20px", background: "#f0f2f5", minHeight: "100vh" }}>
      {/* Top Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "30px",
          alignItems: "center",
        }}
      >
        <div>
          <h1>Teacher Dashboard</h1>
          <p className="text-muted">Welcome, {user?.name}</p>
        </div>
        <button
          onClick={handleLogout}
          style={{
            padding: "8px 16px",
            background: "#e74c3c",
            color: "#fff",
            border: "none",
            borderRadius: "5px",
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </div>

      {/* Dashboard Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
          gap: "20px",
        }}
      >
        <div onClick={() => goToPage("classes")} style={cardStyle}>
          <div className="text-center">
            <i className="fas fa-chalkboard-teacher fa-3x text-primary mb-3"></i>
            <h3>My Classes</h3>
            <p>View and manage your assigned classes</p>
          </div>
        </div>

        <div onClick={() => goToPage("marks")} style={cardStyle}>
          <div className="text-center">
            <i className="fas fa-edit fa-3x text-success mb-3"></i>
            <h3>Enter Marks</h3>
            <p>Add or update student marks for your subjects</p>
          </div>
        </div>

        <div onClick={() => goToPage("analytics")} style={cardStyle}>
          <div className="text-center">
            <i className="fas fa-chart-bar fa-3x text-info mb-3"></i>
            <h3>Class Analytics</h3>
            <p>View performance statistics and reports</p>
          </div>
        </div>

        <div onClick={() => goToPage("students")} style={cardStyle}>
          <div className="text-center">
            <i className="fas fa-users fa-3x text-warning mb-3"></i>
            <h3>Student List</h3>
            <p>View students in your classes</p>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="row mt-4">
        <div className="col-md-3">
          <div className="card text-center">
            <div className="card-body">
              <h5 className="card-title text-primary">Total Classes</h5>
              <h2 className="text-primary">3</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card text-center">
            <div className="card-body">
              <h5 className="card-title text-success">Total Students</h5>
              <h2 className="text-success">45</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card text-center">
            <div className="card-body">
              <h5 className="card-title text-info">Subjects</h5>
              <h2 className="text-info">{(user?.subjects || []).length}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card text-center">
            <div className="card-body">
              <h5 className="card-title text-warning">Pending Marks</h5>
              <h2 className="text-warning">12</h2>
            </div>
          </div>
        </div>
      </div>

      {/* Nested Routes Render Here */}
      <div style={{ marginTop: "40px" }}>
        <Outlet />
      </div>
    </div>
  );
}

// Card Styles
const cardStyle = {
  background: "#fff",
  padding: "30px",
  borderRadius: "10px",
  boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
  cursor: "pointer",
  transition: "transform 0.2s ease, box-shadow 0.2s ease",
  border: "1px solid #e9ecef",
};

export default TeacherDashboard;



