import React, { useRef } from 'react';
import Modal from '../common/Modal';
import { Download, Printer, Building, User, Calendar, CheckCircle, Clock } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import toast from 'react-hot-toast';

export default function PayslipModal({ isOpen, onClose, payslipData }) {
  if (!payslipData) return null;

  const { company, period, employee, salaryBreakdown } = payslipData;
  const curr = company?.currency || '₹';

  const handleDownloadPdf = () => {
    try {
      const doc = new jsPDF();

      // Header Banner
      doc.setFillColor(37, 99, 235); // Blue 600
      doc.rect(0, 0, 210, 32, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text(company?.name || 'Apex Industrial Solutions Ltd.', 14, 16);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(company?.address || 'Industrial Zone, Phase II', 14, 23);
      doc.text(`Official Salary Payslip - ${period?.monthName} ${period?.year}`, 14, 28);

      // Employee Info Box
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Employee Information', 14, 44);

      autoTable(doc, {
        startY: 48,
        head: [['Field', 'Details', 'Field', 'Details']],
        body: [
          ['Employee Name', employee?.name || 'N/A', 'Employee ID', employee?.employee_id || 'N/A'],
          ['Work Type', employee?.work_type === 'part_time' ? 'Part Time' : 'Full Time', 'Salary Structure', `${salaryBreakdown?.salaryType?.toUpperCase()} WAGE`],
          ['Base Wage Rate', `${curr} ${Number(salaryBreakdown?.baseRate || 0).toLocaleString()}`, 'Joining Date', employee?.joining_date || 'N/A']
        ],
        theme: 'striped',
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [71, 85, 105] }
      });

      // Attendance Metrics Box
      const finalY1 = doc.lastAutoTable.finalY + 8;
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Attendance Summary for Month', 14, finalY1);

      autoTable(doc, {
        startY: finalY1 + 4,
        head: [['Working Days', 'Present Days', 'Half Days', 'Late Count', 'Absent Days']],
        body: [
          [
            String(salaryBreakdown?.workingDays || 26),
            String(salaryBreakdown?.presentDays || 0),
            String(salaryBreakdown?.halfDays || 0),
            String(salaryBreakdown?.lateDays || 0),
            String(salaryBreakdown?.absentDays || 0)
          ]
        ],
        theme: 'grid',
        styles: { fontSize: 9, halign: 'center', cellPadding: 4 },
        headStyles: { fillColor: [59, 130, 246] }
      });

      // Salary Breakdown Table
      const finalY2 = doc.lastAutoTable.finalY + 8;
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Earnings & Deductions', 14, finalY2);

      autoTable(doc, {
        startY: finalY2 + 4,
        head: [['Earnings Description', 'Amount', 'Deductions Description', 'Amount']],
        body: [
          [
            'Base Calculated Salary',
            `${curr} ${Number(salaryBreakdown?.calculatedSalary || 0).toLocaleString()}`,
            'Absent / Penalty Deductions',
            `${curr} ${Number(salaryBreakdown?.deductions || 0).toLocaleString()}`
          ],
          [
            'Overtime / Performance Bonus',
            `${curr} ${Number(salaryBreakdown?.bonus || 0).toLocaleString()}`,
            '-',
            '-'
          ],
          [
            { content: 'Gross Earnings', styles: { fontStyle: 'bold' } },
            { content: `${curr} ${(Number(salaryBreakdown?.calculatedSalary || 0) + Number(salaryBreakdown?.bonus || 0)).toLocaleString()}`, styles: { fontStyle: 'bold' } },
            { content: 'Total Deductions', styles: { fontStyle: 'bold' } },
            { content: `${curr} ${Number(salaryBreakdown?.deductions || 0).toLocaleString()}`, styles: { fontStyle: 'bold' } }
          ]
        ],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 4 },
        headStyles: { fillColor: [30, 41, 59] }
      });

      // Net Salary Highlight Box
      const finalY3 = doc.lastAutoTable.finalY + 12;
      doc.setFillColor(240, 253, 244); // light green
      doc.setDrawColor(34, 197, 94); // green border
      doc.roundedRect(14, finalY3, 182, 22, 3, 3, 'FD');

      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(21, 128, 61);
      doc.text(`NET PAYABLE SALARY: ${curr} ${Number(salaryBreakdown?.netSalary || 0).toLocaleString()}`, 20, finalY3 + 10);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Status: ${salaryBreakdown?.status?.toUpperCase()}  |  Payment Method: ${salaryBreakdown?.paymentMethod || 'Bank Transfer'}`, 20, finalY3 + 17);

      // Signatures
      const finalY4 = finalY3 + 45;
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(9);
      doc.line(20, finalY4, 75, finalY4);
      doc.text('Employer Authorized Signature', 20, finalY4 + 5);

      doc.line(135, finalY4, 190, finalY4);
      doc.text('Employee Signature', 145, finalY4 + 5);

      doc.save(`Payslip_${employee?.employee_id}_${period?.monthName}_${period?.year}.pdf`);
      toast.success('Payslip PDF downloaded successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate PDF');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Employee Payslip"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-6">
        {/* Printable Payslip Card */}
        <div id="printable-payslip" className="p-6 rounded-2xl bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 shadow-sm space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-stone-200 dark:border-stone-800 gap-3">
            <div>
              <h2 className="text-xl font-black text-stone-900 dark:text-white tracking-tight">
                {company?.name || 'Apex Industrial Solutions'}
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">{company?.address}</p>
              <p className="text-xs text-stone-400">{company?.phone} • {company?.email}</p>
            </div>
            <div className="text-left sm:text-right">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
                Payslip: {period?.monthName} {period?.year}
              </span>
              <p className="text-xs text-stone-400 mt-1">Generated automatically</p>
            </div>
          </div>

          {/* Employee & Attendance Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-stone-400 font-medium">Employee Name:</span>
              <p className="font-bold text-stone-800 dark:text-stone-100 text-sm mt-0.5">{employee?.name}</p>
            </div>
            <div>
              <span className="text-stone-400 font-medium">Employee ID:</span>
              <p className="font-bold text-stone-800 dark:text-stone-100 text-sm mt-0.5">{employee?.employee_id}</p>
            </div>
            <div>
              <span className="text-stone-400 font-medium">Work Type:</span>
              <p className="font-bold text-stone-800 dark:text-stone-100 text-sm mt-0.5">{employee?.work_type === 'part_time' ? 'Part Time' : 'Full Time'}</p>
            </div>
            <div>
              <span className="text-stone-400 font-medium">Salary Model:</span>
              <p className="font-bold text-amber-600 dark:text-amber-400 text-sm capitalize mt-0.5">{salaryBreakdown?.salaryType} Wage</p>
            </div>
          </div>

          {/* Metrics Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 rounded-xl bg-stone-50 dark:bg-stone-900/50 border border-stone-200/60 dark:border-stone-800/60 text-center">
            <div>
              <p className="text-[11px] text-stone-400 uppercase font-semibold">Working Days</p>
              <p className="text-lg font-bold text-stone-800 dark:text-stone-200">{salaryBreakdown?.workingDays}</p>
            </div>
            <div>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 uppercase font-semibold">Present Days</p>
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{salaryBreakdown?.presentDays}</p>
            </div>
            <div>
              <p className="text-[11px] text-amber-500 uppercase font-semibold">Half Days</p>
              <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{salaryBreakdown?.halfDays}</p>
            </div>
            <div>
              <p className="text-[11px] text-amber-500 uppercase font-semibold">Late Punches</p>
              <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{salaryBreakdown?.lateDays || 0}</p>
            </div>
            <div>
              <p className="text-[11px] text-rose-500 uppercase font-semibold">Absent Days</p>
              <p className="text-lg font-bold text-rose-600 dark:text-rose-400">{salaryBreakdown?.absentDays}</p>
            </div>
          </div>

          {/* Breakdown Table */}
          <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 font-semibold">
                <tr>
                  <th className="px-4 py-2.5">Earnings Item</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5">Deductions Item</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                <tr>
                  <td className="px-4 py-2.5">
                    Calculated Base Wage ({salaryBreakdown?.salaryType === 'daily' ? `${salaryBreakdown?.presentDays + salaryBreakdown?.halfDays*0.5} days @ ${curr}${salaryBreakdown?.baseRate}` : 'Monthly Rate'})
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium">
                    {curr}{Number(salaryBreakdown?.calculatedSalary).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5">Absentee / Penalty Adjustments</td>
                  <td className="px-4 py-2.5 text-right font-medium text-rose-600">
                    {curr}{Number(salaryBreakdown?.deductions).toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5">Incentive / Bonus</td>
                  <td className="px-4 py-2.5 text-right font-medium text-emerald-600">
                    {curr}{Number(salaryBreakdown?.bonus).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5">-</td>
                  <td className="px-4 py-2.5 text-right">-</td>
                </tr>
                <tr className="bg-stone-50 dark:bg-stone-800/40 font-bold">
                  <td className="px-4 py-2.5 text-stone-700 dark:text-stone-200">Total Gross Earnings</td>
                  <td className="px-4 py-2.5 text-right text-stone-800 dark:text-white">
                    {curr}{(Number(salaryBreakdown?.calculatedSalary) + Number(salaryBreakdown?.bonus)).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-stone-700 dark:text-stone-200">Total Deductions</td>
                  <td className="px-4 py-2.5 text-right text-rose-600">
                    {curr}{Number(salaryBreakdown?.deductions).toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Net Pay Banner */}
          <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 gap-3">
            <div>
              <p className="text-xs uppercase font-bold text-emerald-800 dark:text-emerald-400 tracking-wider">
                Net Disbursable Salary
              </p>
              <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300">
                {curr}{Number(salaryBreakdown?.netSalary).toLocaleString()}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                salaryBreakdown?.status === 'Paid'
                  ? 'bg-emerald-200 dark:bg-emerald-800 text-emerald-900 dark:text-emerald-100'
                  : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
              }`}>
                Payment Status: {salaryBreakdown?.status}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100 dark:border-stone-800">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print</span>
          </button>
          <button
            onClick={handleDownloadPdf}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-stone-950 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 shadow-lg shadow-amber-500/25 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Download Official PDF</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
