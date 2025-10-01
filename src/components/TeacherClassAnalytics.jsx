import React, { useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

function TeacherClassAnalytics() {
  const { user } = useAuth();
  const { students, results, subjects } = useData();

  const className = (user?.classes || [])[0];
  const classStudentIds = useMemo(() => students.filter(s => s.class === className).map(s => s.id), [students, className]);
  const classResults = useMemo(() => results.filter(r => classStudentIds.includes(r.studentId)), [results, classStudentIds]);

  const gradeBuckets = useMemo(() => {
    const buckets = { 'A+': 0, 'A': 0, 'B+': 0, 'B': 0, 'C+': 0, 'C': 0, 'F': 0 };
    classResults.forEach(r => { buckets[r.grade] = (buckets[r.grade] || 0) + 1; });
    return buckets;
  }, [classResults]);

  const subjectAverages = useMemo(() => {
    const map = new Map();
    classResults.forEach(r => {
      const sub = subjects.find(s => s.id === r.subjectId);
      const key = sub?.name || String(r.subjectId);
      const arr = map.get(key) || [];
      arr.push((r.marksObtained / r.maxMarks) * 100);
      map.set(key, arr);
    });
    return Array.from(map.entries()).map(([name, arr]) => ({ name, avg: arr.reduce((a,b)=>a+b,0)/arr.length }));
  }, [classResults, subjects]);

  const barData = {
    labels: subjectAverages.map(s => s.name),
    datasets: [{ label: 'Average %', data: subjectAverages.map(s => s.avg), backgroundColor: 'rgba(54,162,235,0.6)' }]
  };

  const distData = {
    labels: Object.keys(gradeBuckets),
    datasets: [{ label: 'Count', data: Object.values(gradeBuckets), backgroundColor: 'rgba(255,99,132,0.6)' }]
  };

  return (
    <div className="row">
      <div className="col-md-7">
        <div className="card mb-3">
          <div className="card-header"><h6 className="mb-0">Subject Averages ({className || 'N/A'})</h6></div>
          <div className="card-body">
            {subjectAverages.length === 0 ? <div className="text-muted">No data</div> : <Bar data={barData} />}
          </div>
        </div>
      </div>
      <div className="col-md-5">
        <div className="card mb-3">
          <div className="card-header"><h6 className="mb-0">Grade Distribution</h6></div>
          <div className="card-body">
            <Bar data={distData} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default TeacherClassAnalytics;


