import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);

const Analytics = ({ data, type = 'admin' }) => {
  // Sample data - in real app, this would come from props or API
  const sampleData = {
    subjects: ['Mathematics', 'Physics', 'Chemistry', 'English', 'Computer Science'],
    studentMarks: [85, 78, 92, 88, 95],
    classAverage: [82, 75, 89, 85, 91],
    gradeDistribution: {
      'A+': 15,
      'A': 25,
      'B+': 30,
      'B': 20,
      'C': 10
    },
    monthlyPerformance: [
      { month: 'Jan', marks: 78 },
      { month: 'Feb', marks: 82 },
      { month: 'Mar', marks: 85 },
      { month: 'Apr', marks: 88 },
      { month: 'May', marks: 91 },
      { month: 'Jun', marks: 89 }
    ]
  };

  // Bar Chart Data
  const barChartData = {
    labels: sampleData.subjects,
    datasets: [
      {
        label: type === 'student' ? 'Your Marks' : 'Class Average',
        data: type === 'student' ? sampleData.studentMarks : sampleData.classAverage,
        backgroundColor: 'rgba(54, 162, 235, 0.6)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1,
      },
      ...(type === 'teacher' ? [{
        label: 'Class Average',
        data: sampleData.classAverage,
        backgroundColor: 'rgba(255, 99, 132, 0.6)',
        borderColor: 'rgba(255, 99, 132, 1)',
        borderWidth: 1,
      }] : [])
    ],
  };

  // Doughnut Chart Data
  const doughnutData = {
    labels: Object.keys(sampleData.gradeDistribution),
    datasets: [
      {
        data: Object.values(sampleData.gradeDistribution),
        backgroundColor: [
          'rgba(40, 167, 69, 0.8)',
          'rgba(0, 123, 255, 0.8)',
          'rgba(255, 193, 7, 0.8)',
          'rgba(220, 53, 69, 0.8)',
          'rgba(108, 117, 125, 0.8)',
        ],
        borderColor: [
          'rgba(40, 167, 69, 1)',
          'rgba(0, 123, 255, 1)',
          'rgba(255, 193, 7, 1)',
          'rgba(220, 53, 69, 1)',
          'rgba(108, 117, 125, 1)',
        ],
        borderWidth: 2,
      },
    ],
  };

  // Line Chart Data
  const lineChartData = {
    labels: sampleData.monthlyPerformance.map(item => item.month),
    datasets: [
      {
        label: 'Performance Trend',
        data: sampleData.monthlyPerformance.map(item => item.marks),
        borderColor: 'rgba(75, 192, 192, 1)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: type === 'student' ? 'Your Academic Performance' : 
              type === 'teacher' ? 'Class Performance Analysis' : 
              'School Performance Overview',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom',
      },
      title: {
        display: true,
        text: 'Grade Distribution',
      },
    },
  };

  const lineOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Performance Trend Over Time',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
      },
    },
  };

  return (
    <div className="container-fluid">
      <div className="row">
        <div className="col-12">
          <h2 className="mb-4">
            <i className="fas fa-chart-bar me-2"></i>
            Analytics Dashboard
          </h2>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="row mb-4">
        <div className="col-md-3">
          <div className="card text-center">
            <div className="card-body">
              <h5 className="card-title text-primary">Total Students</h5>
              <h2 className="text-primary">150</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card text-center">
            <div className="card-body">
              <h5 className="card-title text-success">Average Score</h5>
              <h2 className="text-success">87.5%</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card text-center">
            <div className="card-body">
              <h5 className="card-title text-info">Pass Rate</h5>
              <h2 className="text-info">94.2%</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card text-center">
            <div className="card-body">
              <h5 className="card-title text-warning">Top Performers</h5>
              <h2 className="text-warning">23</h2>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="row mb-4">
        <div className="col-lg-8">
          <div className="card">
            <div className="card-body">
              <Bar data={barChartData} options={chartOptions} />
            </div>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card">
            <div className="card-body">
              <Doughnut data={doughnutData} options={doughnutOptions} />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="card">
            <div className="card-body">
              <Line data={lineChartData} options={lineOptions} />
            </div>
          </div>
        </div>
      </div>

      {/* Additional Statistics */}
      <div className="row">
        <div className="col-md-6">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">Subject-wise Performance</h5>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table table-striped">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Average Score</th>
                      <th>Pass Rate</th>
                      <th>Top Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sampleData.subjects.map((subject, index) => (
                      <tr key={subject}>
                        <td>{subject}</td>
                        <td>{sampleData.classAverage[index]}%</td>
                        <td>
                          <div className="progress" style={{ height: '20px' }}>
                            <div 
                              className="progress-bar" 
                              style={{ width: `${Math.random() * 20 + 80}%` }}
                            >
                              {Math.floor(Math.random() * 20 + 80)}%
                            </div>
                          </div>
                        </td>
                        <td>{Math.floor(Math.random() * 10 + 90)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">Recent Activity</h5>
            </div>
            <div className="card-body">
              <div className="list-group list-group-flush">
                <div className="list-group-item d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="mb-1">New Results Published</h6>
                    <small className="text-muted">Mathematics - Grade 10A</small>
                  </div>
                  <small className="text-muted">2 hours ago</small>
                </div>
                <div className="list-group-item d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="mb-1">Student Added</h6>
                    <small className="text-muted">John Doe - Grade 10B</small>
                  </div>
                  <small className="text-muted">4 hours ago</small>
                </div>
                <div className="list-group-item d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="mb-1">Teacher Assigned</h6>
                    <small className="text-muted">Physics - Mrs. Smith</small>
                  </div>
                  <small className="text-muted">1 day ago</small>
                </div>
                <div className="list-group-item d-flex justify-content-between align-items-center">
                  <div>
                    <h6 className="mb-1">Report Generated</h6>
                    <small className="text-muted">Monthly Performance Report</small>
                  </div>
                  <small className="text-muted">2 days ago</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;





