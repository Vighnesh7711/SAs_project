import React, { createContext, useContext, useState, useEffect } from 'react';
import { studentService, resultService, subjectService } from '../services/api';

const DataContext = createContext();

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

export const DataProvider = ({ children }) => {
  // State for all data
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [results, setResults] = useState([]);
  const [classes, setClasses] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch data from MongoDB backend
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch students - request a large limit so we get all students in one call
        const studentsData = await studentService.getAll({ limit: 10000 });
        // server returns { students, pagination } or an array
        const studentsArray = Array.isArray(studentsData) ? studentsData : (studentsData?.students || []);
        // Normalize server student objects to the shape used by the UI
        const normalizedStudents = studentsArray.map(s => ({
          id: s._id || s.id,
          studentId: s.rollNumber ? String(s.rollNumber) : (s._id ? String(s._id) : ''),
          name: s.user?.name || s.name || '',
          email: s.user?.email || s.email || '',
          class: s.className || s.class || '',
          rollNumber: s.rollNumber || '',
          dateOfBirth: s.dateOfBirth || s.dob || '',
          phone: s.user?.phoneNumber || s.phone || '',
          address: s.user?.address || s.address || '',
          parentName: s.parentName || '',
          parentPhone: s.parentPhone || '',
          isActive: s.isActive !== undefined ? s.isActive : (s.user?.isActive ?? true),
          createdAt: s.createdAt || s.createdAt || ''
        }));
        setStudents(normalizedStudents);

        // Fetch subjects
        const subjectsData = await subjectService.getAll();
        const subjectsArray = Array.isArray(subjectsData) ? subjectsData : (subjectsData?.subjects || []);
        setSubjects(subjectsArray);

        // Fetch results
        const resultsData = await resultService.getAll();
        const resultsArray = Array.isArray(resultsData) ? resultsData : (resultsData?.results || []);
        setResults(resultsArray);

        setLoading(false);
      } catch (err) {
        console.error("Error fetching data:", err);
        setError("Failed to load data from server. Ensure the backend is running and you are authenticated with an admin/teacher account.");
        setLoading(false);

        // Do not populate mock data — prefer showing empty lists so UI reflects the DB state only
        setStudents([]);
        setTeachers([]);
        setSubjects([]);
        setClasses([]);
        setResults([]);
      }
    };

    fetchData();
  }, []);

  // Student CRUD operations
  const addStudent = (studentData) => {
    const newStudent = {
      ...studentData,
      id: Date.now(),
      studentId: `STU${String(students.length + 1).padStart(3, '0')}`,
      createdAt: new Date().toISOString(),
      isActive: true
    };
    setStudents(prev => [...prev, newStudent]);
    logActivity('student', 'created', `Added student: ${newStudent.name}`);
    return newStudent;
  };

  const updateStudent = (id, studentData) => {
    setStudents(prev => prev.map(student => 
      student.id === id ? { ...student, ...studentData } : student
    ));
    const student = students.find(s => s.id === id);
    logActivity('student', 'updated', `Updated student: ${student?.name}`);
  };

  const deleteStudent = (id) => {
    const student = students.find(s => s.id === id);
    setStudents(prev => prev.filter(student => student.id !== id));
    logActivity('student', 'deleted', `Deleted student: ${student?.name}`);
  };

  // Teacher CRUD operations
  const addTeacher = (teacherData) => {
    const newTeacher = {
      ...teacherData,
      id: Date.now(),
      teacherId: `TCH${String(teachers.length + 1).padStart(3, '0')}`,
      createdAt: new Date().toISOString(),
      isActive: true
    };
    setTeachers(prev => [...prev, newTeacher]);
    logActivity('teacher', 'created', `Added teacher: ${newTeacher.name}`);
    return newTeacher;
  };

  const updateTeacher = (id, teacherData) => {
    setTeachers(prev => prev.map(teacher => 
      teacher.id === id ? { ...teacher, ...teacherData } : teacher
    ));
    const teacher = teachers.find(t => t.id === id);
    logActivity('teacher', 'updated', `Updated teacher: ${teacher?.name}`);
  };

  const deleteTeacher = (id) => {
    const teacher = teachers.find(t => t.id === id);
    setTeachers(prev => prev.filter(teacher => teacher.id !== id));
    logActivity('teacher', 'deleted', `Deleted teacher: ${teacher?.name}`);
  };

  // Subject CRUD operations
  const addSubject = (subjectData) => {
    const newSubject = {
      ...subjectData,
      id: Date.now(),
      subjectCode: `SUB${String(subjects.length + 1).padStart(3, '0')}`,
      createdAt: new Date().toISOString(),
      isActive: true
    };
    setSubjects(prev => [...prev, newSubject]);
    logActivity('subject', 'created', `Added subject: ${newSubject.name}`);
    return newSubject;
  };

  const updateSubject = (id, subjectData) => {
    setSubjects(prev => prev.map(subject => 
      subject.id === id ? { ...subject, ...subjectData } : subject
    ));
    const subject = subjects.find(s => s.id === id);
    logActivity('subject', 'updated', `Updated subject: ${subject?.name}`);
  };

  const deleteSubject = (id) => {
    const subject = subjects.find(s => s.id === id);
    setSubjects(prev => prev.filter(subject => subject.id !== id));
    logActivity('subject', 'deleted', `Deleted subject: ${subject?.name}`);
  };

  // Result operations
  const addResult = (resultData) => {
    const newResult = {
      ...resultData,
      id: Date.now(),
      createdAt: new Date().toISOString(),
      isPublished: false
    };
    setResults(prev => [...prev, newResult]);
    logActivity('result', 'created', `Added result for student ${resultData.studentId}`);
    return newResult;
  };

  const updateResult = (id, resultData) => {
    setResults(prev => prev.map(result => 
      result.id === id ? { ...result, ...resultData } : result
    ));
    logActivity('result', 'updated', `Updated result ${id}`);
  };

  const publishResults = (resultIds) => {
    setResults(prev => prev.map(result => 
      resultIds.includes(result.id) ? { ...result, isPublished: true } : result
    ));
    logActivity('result', 'published', `Published ${resultIds.length} results`);
  };

  const unpublishResults = (resultIds) => {
    setResults(prev => prev.map(result => 
      resultIds.includes(result.id) ? { ...result, isPublished: false } : result
    ));
    logActivity('result', 'unpublished', `Unpublished ${resultIds.length} results`);
  };

  // Utility functions
  const calculateGrade = (marks, maxMarks) => {
    const percentage = (marks / maxMarks) * 100;
    if (percentage >= 90) return 'A+';
    if (percentage >= 80) return 'A';
    if (percentage >= 70) return 'B+';
    if (percentage >= 60) return 'B';
    if (percentage >= 50) return 'C+';
    if (percentage >= 40) return 'C';
    return 'F';
  };

  const getStudentResults = (studentId) => {
    return results.filter(result => result.studentId === studentId);
  };

  const getClassResults = (className) => {
    const classStudents = students.filter(student => student.class === className);
    const studentIds = classStudents.map(student => student.id);
    return results.filter(result => studentIds.includes(result.studentId));
  };

  const getTeacherSubjects = (teacherId) => {
    return subjects.filter(subject => subject.teacherId === teacherId);
  };

  const getClassStudents = (className) => {
    return students.filter(student => student.class === className);
  };

  const addNotification = (notification) => {
    const newNotification = {
      id: Date.now(),
      ...notification,
      createdAt: new Date().toISOString(),
      isRead: false
    };
    setNotifications(prev => [...prev, newNotification]);
  };

  const markNotificationAsRead = (id) => {
    setNotifications(prev => prev.map(notification => 
      notification.id === id ? { ...notification, isRead: true } : notification
    ));
  };

  const logActivity = (entity, action, description) => {
    const newLog = {
      id: Date.now(),
      entity,
      action,
      description,
      timestamp: new Date().toISOString()
    };
    setActivityLogs(prev => [newLog, ...prev].slice(0, 100)); // Keep only last 100 logs
  };

  // CSV Import/Export functions
  const exportToCSV = (data, filename) => {
    if (data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const importFromCSV = (csvData, type) => {
    try {
      const lines = csvData.split('\n');
      const headers = lines[0].split(',').map(h => h.replace(/"/g, ''));
      const data = lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.replace(/"/g, ''));
        return headers.reduce((obj, header, index) => {
          obj[header] = values[index] || '';
          return obj;
        }, {});
      });

      switch (type) {
        case 'students':
          data.forEach(studentData => addStudent(studentData));
          break;
        case 'teachers':
          data.forEach(teacherData => addTeacher(teacherData));
          break;
        case 'subjects':
          data.forEach(subjectData => addSubject(subjectData));
          break;
        default:
          throw new Error('Invalid import type');
      }
      return { success: true, message: `Successfully imported ${data.length} records` };
    } catch (error) {
      return { success: false, message: 'Error importing CSV data' };
    }
  };

  const value = {
    // Data
    students,
    teachers,
    subjects,
    results,
    classes,
    notifications,
    activityLogs,

    // Student operations
    addStudent,
    updateStudent,
    deleteStudent,

    // Teacher operations
    addTeacher,
    updateTeacher,
    deleteTeacher,

    // Subject operations
    addSubject,
    updateSubject,
    deleteSubject,

    // Result operations
    addResult,
    updateResult,
    publishResults,
    unpublishResults,

    // Utility functions
    calculateGrade,
    getStudentResults,
    getClassResults,
    getTeacherSubjects,
    getClassStudents,

    // Notification operations
    addNotification,
    markNotificationAsRead,

    // CSV operations
    exportToCSV,
    importFromCSV
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
};
