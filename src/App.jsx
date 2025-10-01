import Header from './components/Header'
import Slider from './components/Slider'
import Footer from './components/Footer'
import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
import { AuthProvider } from './contexts/AuthContext'
import { DataProvider } from './contexts/DataContext'
import ProtectedRoute from './components/ProtectedRoute'
import Unauthorized from './components/Unauthorized'

import Contact from './pages/Contact'
import Login from './pages/Login'
import Register from './pages/Register'
import PageNotFound from './components/PageNotFound'

import AdminDashboard from './components/AdminDashboard'
import StudentDashboard from './components/StudentDashboard'
import TeacherDashboard from './components/TeacherDashboard'
import ManageStudent from './components/ManageStudent'
import ManageTeachers from './components/ManageTeachers'
import ManageSubject from './components/ManageSubject'
import AddResults from './components/AddResults'
import Reports from './components/Reports'
import TeacherClasses from './components/TeacherClasses'
import TeacherEnterMarks from './components/TeacherEnterMarks'
import TeacherClassAnalytics from './components/TeacherClassAnalytics'
import StudentResults from './components/StudentResults'
import StudentProfile from './components/StudentProfile'

function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <Router>
        <div className="container-fluid">
          {/* Header */}
          <div className="row my-1">
            <div className="col-12">
              <Header />
            </div>
          </div>

          {/* Main content */}
          <Routes>
            {/* Home page with Slider */}
            <Route
              path="/"
              element={
                <div className="row">
                  <div className="col-12">
                    <Slider />
                  </div>
                </div>
              }
            />

            {/* Public pages */}
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* Protected Admin routes */}
            <Route 
              path="/admin/dashboard/*" 
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            >
              <Route index element={<h3>Welcome Admin!</h3>} />
              <Route path="students" element={<ManageStudent />} />
              <Route path="teachers" element={<ManageTeachers />} />
              <Route path="subjects" element={<ManageSubject />} />
              <Route path="add-results" element={<AddResults />} />
              <Route path="reports" element={<Reports />} />
            </Route>

            {/* Protected Teacher routes */}
            <Route 
              path="/teacher/dashboard/*" 
              element={
                <ProtectedRoute allowedRoles={['teacher']}>
                  <TeacherDashboard />
                </ProtectedRoute>
              }
            >
              <Route index element={<h3>Welcome Teacher!</h3>} />
              <Route path="classes" element={<TeacherClasses />} />
              <Route path="marks" element={<TeacherEnterMarks />} />
              <Route path="analytics" element={<TeacherClassAnalytics />} />
            </Route>

            {/* Protected Student routes */}
            <Route 
              path="/student/dashboard/*" 
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            >
              <Route index element={<h3>Welcome Student!</h3>} />
              <Route path="results" element={<StudentResults />} />
              <Route path="profile" element={<StudentProfile />} />
            </Route>

            {/* 404 fallback */}
            <Route path="*" element={<PageNotFound />} />
          </Routes>

          {/* Footer */}
          <div className="row">
            <div className="col-12">
              <Footer />
            </div>
          </div>
        </div>
        </Router>
      </DataProvider>
    </AuthProvider>
  )
}

export default App
