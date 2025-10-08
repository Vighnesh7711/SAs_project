import React from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const PDFGenerator = ({ studentData, results }) => {
  const generatePDF = async () => {
    try {
      // Create a temporary div to render the report card
      const reportCardElement = document.createElement('div');
      reportCardElement.innerHTML = `
        <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; background: white;">
          <div style="text-align: center; border-bottom: 3px solid #007bff; padding-bottom: 20px; margin-bottom: 30px;">
            <h1 style="color: #007bff; margin: 0; font-size: 28px;">STUDENT REPORT CARD</h1>
            <h2 style="color: #333; margin: 10px 0; font-size: 20px;">Academic Year 2024-2025</h2>
          </div>
          
          <div style="display: flex; justify-content: space-between; margin-bottom: 30px; background: #f8f9fa; padding: 20px; border-radius: 8px;">
            <div>
              <h3 style="color: #333; margin: 0 0 10px 0;">Student Information</h3>
              <p style="margin: 5px 0;"><strong>Name:</strong> ${studentData.name}</p>
              <p style="margin: 5px 0;"><strong>Student ID:</strong> ${studentData.studentId}</p>
              <p style="margin: 5px 0;"><strong>Class:</strong> ${studentData.class}</p>
              <p style="margin: 5px 0;"><strong>Email:</strong> ${studentData.email}</p>
            </div>
            <div style="text-align: right;">
              <div style="width: 100px; height: 100px; background: #007bff; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 24px; font-weight: bold;">
                ${studentData.name.charAt(0)}
              </div>
            </div>
          </div>

          <div style="margin-bottom: 30px;">
            <h3 style="color: #333; margin: 0 0 20px 0;">Academic Performance</h3>
            <table style="width: 100%; border-collapse: collapse; border: 1px solid #ddd;">
              <thead>
                <tr style="background: #007bff; color: white;">
                  <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Subject</th>
                  <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Marks Obtained</th>
                  <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Total Marks</th>
                  <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Percentage</th>
                  <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Grade</th>
                </tr>
              </thead>
              <tbody>
                ${results.map(result => `
                  <tr>
                    <td style="padding: 12px; border: 1px solid #ddd;">${result.subject}</td>
                    <td style="padding: 12px; text-align: center; border: 1px solid #ddd;">${result.marks}</td>
                    <td style="padding: 12px; text-align: center; border: 1px solid #ddd;">${result.total}</td>
                    <td style="padding: 12px; text-align: center; border: 1px solid #ddd;">${((result.marks / result.total) * 100).toFixed(1)}%</td>
                    <td style="padding: 12px; text-align: center; border: 1px solid #ddd;">
                      <span style="background: ${result.grade === 'A+' ? '#28a745' : result.grade === 'A' ? '#007bff' : '#ffc107'}; color: white; padding: 4px 8px; border-radius: 4px; font-weight: bold;">
                        ${result.grade}
                      </span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div style="display: flex; justify-content: space-between; margin-bottom: 30px; background: #f8f9fa; padding: 20px; border-radius: 8px;">
            <div>
              <h4 style="color: #333; margin: 0 0 10px 0;">Overall Performance</h4>
              <p style="margin: 5px 0;"><strong>Total Marks:</strong> ${results.reduce((sum, r) => sum + r.marks, 0)} / ${results.reduce((sum, r) => sum + r.total, 0)}</p>
              <p style="margin: 5px 0;"><strong>Average Percentage:</strong> ${((results.reduce((sum, r) => sum + r.marks, 0) / results.reduce((sum, r) => sum + r.total, 0)) * 100).toFixed(1)}%</p>
              <p style="margin: 5px 0;"><strong>Overall Grade:</strong> 
                <span style="background: #28a745; color: white; padding: 4px 8px; border-radius: 4px; font-weight: bold;">
                  ${(() => {
                    const percentage = (results.reduce((sum, r) => sum + r.marks, 0) / results.reduce((sum, r) => sum + r.total, 0)) * 100;
                    return percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B+' : 'B';
                  })()}
                </span>
              </p>
            </div>
          </div>

          <div style="text-align: center; margin-top: 40px; border-top: 2px solid #007bff; padding-top: 20px;">
            <p style="color: #666; margin: 5px 0;">Generated on: ${new Date().toLocaleDateString()}</p>
            <p style="color: #666; margin: 5px 0;">This is an official document of the Student Result Management System</p>
          </div>
        </div>
      `;

      // Append to body temporarily
      document.body.appendChild(reportCardElement);

      // Generate canvas from HTML
      const canvas = await html2canvas(reportCardElement, {
        scale: 2,
        useCORS: true,
        allowTaint: true
      });

      // Remove temporary element
      document.body.removeChild(reportCardElement);

      // Create PDF
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // Save the PDF
      pdf.save(`${studentData.name}_ReportCard_${new Date().getFullYear()}.pdf`);

    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    }
  };

  return (
    <button 
      onClick={generatePDF}
      className="btn btn-primary btn-lg"
      style={{ margin: '20px 0' }}
    >
      <i className="fas fa-download me-2"></i>
      Download Report Card (PDF)
    </button>
  );
};

export default PDFGenerator;





