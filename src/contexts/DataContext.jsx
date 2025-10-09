import React, { createContext, useContext, useState, useEffect } from 'react';
import { studentService, resultService, subjectService, teacherService } from '../services/api';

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
        
        // Fetch students
        const studentsData = await studentService.getAll();
        setStudents(studentsData);
        
        // Fetch subjects
        const subjectsData = await subjectService.getAll();
        setSubjects(subjectsData);
        // Fetch teachers
        try {
          const teachersData = await teacherService.getAll();
          setTeachers(teachersData);
        } catch (tErr) {
          // Keep going - we'll fall back to mock teachers below
          console.warn('Failed to load teachers from API, using local fallback', tErr.message || tErr);
        }
        
        // Fetch results
        const resultsData = await resultService.getAll();
        setResults(resultsData);
        
        setLoading(false);
      } catch (err) {
        console.error("Error fetching data:", err);
        setError("Failed to load data from server. Please try again later.");
        setLoading(false);
      }
    };
    
    fetchData();
    // Fallback mock data in case API fails
    const initialStudents = [
      {
        _id: '1',
        studentId: 'STU001',
        name: 'Alice Johnson',
        email: 'alice@school.com',
        class: 'Grade 10A',
        rollNumber: '001',
        dateOfBirth: '2005-03-15',
        phone: '+1234567890',
        address: '123 Main St, City',
        parentName: 'John Johnson',
        parentPhone: '+1234567891',
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 2,
        studentId: 'STU002',
        name: 'Bob Brown',
        email: 'bob@school.com',
        class: 'Grade 10B',
        rollNumber: '002',
        dateOfBirth: '2005-07-22',
        phone: '+1234567892',
        address: '456 Oak Ave, City',
        parentName: 'Jane Brown',
        parentPhone: '+1234567893',
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 3,
        studentId: 'STU003',
        name: 'Charlie Davis',
        email: 'charlie@school.com',
        class: 'Grade 10A',
        rollNumber: '003',
        dateOfBirth: '2005-11-08',
        phone: '+1234567894',
        address: '789 Pine St, City',
        parentName: 'Mike Davis',
        parentPhone: '+1234567895',
        isActive: true,
        createdAt: new Date().toISOString()
      }
    ];

    const initialTeachers = [
      {
        id: 1,
        teacherId: 'TCH001',
        name: 'John Smith',
        email: 'john@school.com',
        phone: '+1234567800',
        address: '100 Teacher St, City',
        subjects: ['Mathematics', 'Physics'],
        classes: ['Grade 10A', 'Grade 10B'],
        qualification: 'M.Sc Mathematics',
        experience: '5 years',
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 2,
        teacherId: 'TCH002',
        name: 'Sarah Wilson',
        email: 'sarah@school.com',
        phone: '+1234567801',
        address: '200 Teacher Ave, City',
        subjects: ['English', 'History'],
        classes: ['Grade 10A', 'Grade 10B'],
        qualification: 'M.A English Literature',
        experience: '7 years',
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 3,
        teacherId: 'TCH003',
        name: 'Mike Johnson',
        email: 'mike@school.com',
        phone: '+1234567802',
        address: '300 Teacher Blvd, City',
        subjects: ['Chemistry', 'Biology'],
        classes: ['Grade 10A', 'Grade 10B'],
        qualification: 'M.Sc Chemistry',
        experience: '4 years',
        isActive: true,
        createdAt: new Date().toISOString()
      }
    ];

    const initialSubjects = [
      {
        id: 1,
        subjectCode: 'MATH101',
        name: 'Mathematics',
        description: 'Advanced Mathematics',
        credits: 4,
        teacherId: 1,
        class: 'Grade 10A',
        maxMarks: 100,
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 2,
        subjectCode: 'PHY101',
        name: 'Physics',
        description: 'Physics Fundamentals',
        credits: 3,
        teacherId: 1,
        class: 'Grade 10A',
        maxMarks: 100,
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 3,
        subjectCode: 'ENG101',
        name: 'English',
        description: 'English Literature',
        credits: 3,
        teacherId: 2,
        class: 'Grade 10A',
        maxMarks: 100,
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 4,
        subjectCode: 'HIST101',
        name: 'History',
        description: 'World History',
        credits: 2,
        teacherId: 2,
        class: 'Grade 10A',
        maxMarks: 100,
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 5,
        subjectCode: 'CHEM101',
        name: 'Chemistry',
        description: 'General Chemistry',
        credits: 3,
        teacherId: 3,
        class: 'Grade 10A',
        maxMarks: 100,
        isActive: true,
        createdAt: new Date().toISOString()
      }
    ];

    const initialClasses = [
      { id: 1, name: 'Grade 10A', description: 'Grade 10 Section A', capacity: 30 },
      { id: 2, name: 'Grade 10B', description: 'Grade 10 Section B', capacity: 30 },
      { id: 3, name: 'Grade 11A', description: 'Grade 11 Section A', capacity: 30 },
      { id: 4, name: 'Grade 11B', description: 'Grade 11 Section B', capacity: 30 }
    ];

    const initialResults = [
      {
        id: 1,
        studentId: 1,
        subjectId: 1,
        examType: 'Midterm',
        marksObtained: 85,
        maxMarks: 100,
        grade: 'A',
        semester: 'Fall 2024',
        isPublished: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 2,
        studentId: 1,
        subjectId: 2,
        examType: 'Midterm',
        marksObtained: 78,
        maxMarks: 100,
        grade: 'B+',
        semester: 'Fall 2024',
        isPublished: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 3,
        studentId: 2,
        subjectId: 1,
        examType: 'Midterm',
        marksObtained: 92,
        maxMarks: 100,
        grade: 'A+',
        semester: 'Fall 2024',
        isPublished: true,
        createdAt: new Date().toISOString()
      }
    ];

  setStudents(initialStudents);
  // Only apply fallback teachers if teachers list is still empty
  setTeachers((prev) => (prev && prev.length > 0 ? prev : initialTeachers));
    setSubjects(initialSubjects);
    setClasses(initialClasses);
    setResults(initialResults);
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
