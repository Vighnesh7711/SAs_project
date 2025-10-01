import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"

function Header() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const handleLogin = () => {
    navigate("/login")
  }
  
  const handleRegister = () => {
    navigate("/register")
  }

  const handleLogout = () => {
    logout()
    navigate("/")
  }

  const getDashboardLink = () => {
    if (!user) return null
    
    switch (user.role) {
      case 'admin':
        return '/admin/dashboard'
      case 'teacher':
        return '/teacher/dashboard'
      case 'student':
        return '/student/dashboard'
      default:
        return '/'
    }
  }

  return (
    <div>
      {/* Full navbar background */}
      <nav className="navbar navbar-expand-lg navbar-dark bg-dark">
        <div className="container-fluid">
          <a className="navbar-brand" href="#">
           Student Result Managemt 
          </a>
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarSupportedContent"
            aria-controls="navbarSupportedContent"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>
          <div className="collapse navbar-collapse" id="navbarSupportedContent">
            <ul className="navbar-nav me-auto mb-2 mb-lg-0">
              <li className="nav-item">
                <Link className="nav-link" to="/">
                  Home
                </Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link" to="/contact">
                  Contact us
                </Link>
              </li>
              {user && (
                <li className="nav-item">
                  <Link className="nav-link" to={getDashboardLink()}>
                    Dashboard
                  </Link>
                </li>
              )}
            </ul>
            
            {user ? (
              <div className="d-flex align-items-center">
                <span className="text-light me-3">
                  <i className="fas fa-user me-1"></i>
                  Welcome, {user.name} ({user.role})
                </span>
                <button
                  onClick={handleLogout}
                  className="btn btn-outline-light"
                  type="button"
                >
                  <i className="fas fa-sign-out-alt me-1"></i>
                  Logout
                </button>
              </div>
            ) : (
              <div className="d-flex">
                <button
                  onClick={handleLogin}
                  className="btn btn-outline-light me-2"
                  type="button"
                >
                  Login
                </button>
                <button
                  onClick={handleRegister}
                  className="btn btn-outline-light"
                  type="button"
                >
                  Register
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>
    </div>
  )
}
export default Header
