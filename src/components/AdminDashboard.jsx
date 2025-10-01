import React from "react";
import { useNavigate, Outlet } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

function AdminDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  // Logout → back to login page
  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Go to a specific nested page
  const goToPage = (path) => {
    // ✅ use a relative path that matches your App.jsx routes
    navigate(`/admin/dashboard/${path}`);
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
        <h1>Admin Dashboard</h1>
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
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "20px",
        }}
      >
        <div onClick={() => goToPage("students")} style={cardStyle}>
          <h3>Manage Students</h3>
          <p>Add, edit, or remove student info</p>
        </div>

        <div onClick={() => goToPage("teachers")} style={cardStyle}>
          <h3>Manage Teachers</h3>
          <p>Add or edit teacher accounts</p>
        </div>

        <div onClick={() => goToPage("subjects")} style={cardStyle}>
          <h3>Manage Subjects</h3>
          <p>Add or edit subjects/courses</p>
        </div>

        <div onClick={() => goToPage("add-results")} style={cardStyle}>
          <h3>Add/View Results</h3>
          <p>Upload or check student results</p>
        </div>

        <div onClick={() => goToPage("reports")} style={cardStyle}>
          <h3>Reports & Analytics</h3>
          <p>View top students, pass/fail stats</p>
        </div>
      </div>

      {/* Nested Routes Render Here */}
      <div style={{ marginTop: "40px" }}>
        <Outlet />
      </div>
    </div>
  );
}

// ✅ Card Styles
const cardStyle = {
  background: "#3da1d6",
  padding: "20px",
  borderRadius: "10px",
  boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
  cursor: "pointer",
  transition: "transform 0.2s ease, box-shadow 0.2s ease",
};

export default AdminDashboard;
