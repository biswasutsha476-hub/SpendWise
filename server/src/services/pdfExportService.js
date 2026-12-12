import PDFDocument from 'pdfkit';

const fmtAmount = (amount, currency = 'INR') => {
  const num = Number(amount || 0);
  const abs = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${num < 0 ? '-' : ''}${currency} ${abs}`;
};

const fmtDate = (val) => {
  if (!val) return 'N/A';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toISOString().slice(0, 10);
};

const clipText = (str, max = 32) => {
  const s = String(str || '');
  return s.length > max ? `${s.slice(0, max - 3)}...` : s;
};

export const generateFinancialReportPdf = ({ user, transactions = [], budgets = [] }) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 42, size: 'A4', bufferPages: true });
      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const currency = user.currency || 'INR';
      const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
      const startX = doc.page.margins.left;

      const ensureSpace = (neededHeight = 60) => {
        if (doc.y + neededHeight > doc.page.height - doc.page.margins.bottom - 20) {
          doc.addPage();
        }
      };

      const drawSectionHeader = (title) => {
        ensureSpace(45);
        doc.moveDown(0.5);
        const y = doc.y;
        doc.rect(startX, y, pageWidth, 22).fill('#ede9fe');
        doc
          .fillColor('#4c1d95')
          .font('Helvetica-Bold')
          .fontSize(11)
          .text(title, startX + 10, y + 6);
        doc.y = y + 30;
        doc.fillColor('#171230').font('Helvetica').fontSize(9.5);
      };

      // Top Purple Header Banner
      doc.rect(0, 0, doc.page.width, 86).fill('#5b21b6');
      doc
        .fillColor('#ffffff')
        .font('Helvetica-Bold')
        .fontSize(22)
        .text('SpendWise', startX, 22);
      doc
        .fillColor('#ddd6fe')
        .font('Helvetica')
        .fontSize(10.5)
        .text('Smart Financial Management System — Financial Statement & Backup', startX, 49);
      doc
        .fillColor('#e9d5ff')
        .fontSize(8.5)
        .text(`Generated: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`, startX, 64);

      doc.y = 104;
      doc.fillColor('#171230');

      // Section 1: Profile & Financial Baseline
      drawSectionHeader('1. Profile, Education & Financial Setup');

      const leftCol = [
        `Full Name: ${user.fullName || 'N/A'}`,
        `Email: ${user.email || 'N/A'}`,
        `Phone: ${user.phone || 'N/A'}`,
        `Age / Gender: ${user.age || 'N/A'} / ${user.gender || 'N/A'}`,
        `Institution: ${user.schoolName || 'N/A'}`,
        `Course: ${user.courseDepartment || 'N/A'} (${user.educationLevel || 'N/A'})`,
        `Year / Semester: ${user.academicYear || 'N/A'} / ${user.semester || 'N/A'}`,
      ];

      const rightCol = [
        `Currency: ${currency}`,
        `Monthly Income Baseline: ${fmtAmount(user.monthlyIncome, currency)}`,
        `Income Source: ${user.incomeSource || 'N/A'}`,
        `Family Support: ${fmtAmount(user.familySupport, currency)}`,
        `Initial Savings: ${fmtAmount(user.initialSavings, currency)}`,
        `Monthly Savings Target: ${fmtAmount(user.monthlySavingsTarget, currency)}`,
        `Goal: ${user.savingsGoal || 'N/A'} (${fmtAmount(user.targetAmount, currency)} by ${fmtDate(user.targetDate)})`,
      ];

      const rowStartY = doc.y;
      doc.font('Helvetica').fontSize(9.5).fillColor('#2d254c');
      leftCol.forEach((line, i) => {
        doc.text(clipText(line, 48), startX, rowStartY + i * 15, { width: pageWidth / 2 - 8 });
      });
      rightCol.forEach((line, i) => {
        doc.text(clipText(line, 52), startX + pageWidth / 2 + 8, rowStartY + i * 15, {
          width: pageWidth / 2 - 8,
        });
      });
      doc.y = rowStartY + Math.max(leftCol.length, rightCol.length) * 15 + 8;

      // Section 2: Financial Totals Summary
      const totalIncome = transactions
        .filter((t) => t.type === 'income')
        .reduce((acc, t) => acc + Number(t.amount || 0), 0);
      const totalExpenses = transactions
        .filter((t) => t.type === 'expense')
        .reduce((acc, t) => acc + Number(t.amount || 0), 0);
      const totalBalance = Number(user.initialSavings || 0) + totalIncome - totalExpenses;

      drawSectionHeader('2. Overall Financial Summary');
      const boxY = doc.y;
      const boxW = (pageWidth - 18) / 4;
      const summaryBoxes = [
        { label: 'Total Balance', value: fmtAmount(totalBalance, currency), bg: '#f3efff', fg: '#5b21b6' },
        { label: 'Recorded Income', value: fmtAmount(totalIncome, currency), bg: '#ecfdf5', fg: '#047857' },
        { label: 'Recorded Expenses', value: fmtAmount(totalExpenses, currency), bg: '#fff1f2', fg: '#be123c' },
        { label: 'Transactions Count', value: String(transactions.length), bg: '#eef2ff', fg: '#3730a3' },
      ];

      summaryBoxes.forEach((b, idx) => {
        const bx = startX + idx * (boxW + 6);
        doc.roundedRect(bx, boxY, boxW, 44, 6).fill(b.bg);
        doc.fillColor('#524973').font('Helvetica').fontSize(8).text(b.label, bx + 8, boxY + 8, { width: boxW - 16 });
        doc.fillColor(b.fg).font('Helvetica-Bold').fontSize(10).text(b.value, bx + 8, boxY + 22, { width: boxW - 16 });
      });
      doc.y = boxY + 56;

      // Section 3: Budgets Overview
      drawSectionHeader(`3. Budgets (${budgets.length})`);
      if (budgets.length === 0) {
        doc.fillColor('#5c5478').font('Helvetica').fontSize(9.5).text('No budgets configured yet.', startX);
        doc.moveDown(0.5);
      } else {
        // Compute spent per month/year/category
        const spendIndex = {};
        const monthlyExpenseIndex = {};
        for (const tx of transactions) {
          if (tx.type !== 'expense') continue;
          const d = new Date(tx.date);
          const ym = `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`;
          monthlyExpenseIndex[ym] = (monthlyExpenseIndex[ym] || 0) + Number(tx.amount || 0);
          const key = `${ym}-${tx.category}`;
          spendIndex[key] = (spendIndex[key] || 0) + Number(tx.amount || 0);
        }

        const colX = [startX, startX + 80, startX + 200, startX + 305, startX + 410];
        const headerY = doc.y;
        doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#4c1d95');
        doc.text('Period', colX[0], headerY);
        doc.text('Category', colX[1], headerY);
        doc.text('Limit', colX[2], headerY);
        doc.text('Spent', colX[3], headerY);
        doc.text('Remaining', colX[4], headerY);
        doc.y = headerY + 15;

        budgets.forEach((b, idx) => {
          ensureSpace(20);
          const y = doc.y;
          if (idx % 2 === 0) {
            doc.rect(startX, y - 2, pageWidth, 15).fill('#faf8ff');
          }
          const ym = `${b.year}-${b.month}`;
          const spent = b.category === 'Overall' ? monthlyExpenseIndex[ym] || 0 : spendIndex[`${ym}-${b.category}`] || 0;
          const remaining = Number(b.limitAmount || 0) - spent;

          doc.font('Helvetica').fontSize(8.5).fillColor('#171230');
          doc.text(`${String(b.month).padStart(2, '0')}/${b.year}`, colX[0], y);
          doc.text(clipText(b.category, 20), colX[1], y);
          doc.text(fmtAmount(b.limitAmount, currency), colX[2], y);
          doc.text(fmtAmount(spent, currency), colX[3], y);
          doc.fillColor(remaining < 0 ? '#be123c' : '#047857').text(fmtAmount(remaining, currency), colX[4], y);
          doc.y = y + 16;
        });
      }

      // Section 4: Transaction History
      drawSectionHeader(`4. Transaction History (${transactions.length})`);
      if (transactions.length === 0) {
        doc.fillColor('#5c5478').font('Helvetica').fontSize(9.5).text('No transactions recorded yet.', startX);
      } else {
        const txCols = [startX, startX + 68, startX + 215, startX + 300, startX + 355, startX + 425];
        const drawTxHeader = () => {
          const hy = doc.y;
          doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#4c1d95');
          doc.text('Date', txCols[0], hy);
          doc.text('Title', txCols[1], hy);
          doc.text('Category', txCols[2], hy);
          doc.text('Type', txCols[3], hy);
          doc.text('Method', txCols[4], hy);
          doc.text('Amount', txCols[5], hy);
          doc.y = hy + 15;
        };

        drawTxHeader();

        transactions.forEach((tx, idx) => {
          if (doc.y + 18 > doc.page.height - doc.page.margins.bottom - 20) {
            doc.addPage();
            drawTxHeader();
          }
          const y = doc.y;
          if (idx % 2 === 0) {
            doc.rect(startX, y - 2, pageWidth, 15).fill('#faf8ff');
          }

          doc.font('Helvetica').fontSize(8.5).fillColor('#171230');
          doc.text(fmtDate(tx.date), txCols[0], y);
          doc.text(clipText(tx.title, 26), txCols[1], y);
          doc.text(clipText(tx.category, 14), txCols[2], y);
          doc.text(tx.type === 'income' ? 'Income' : 'Expense', txCols[3], y);
          doc.text(clipText(tx.paymentMethod || 'UPI', 12), txCols[4], y);
          doc
            .fillColor(tx.type === 'income' ? '#047857' : '#be123c')
            .text(`${tx.type === 'income' ? '+' : '-'}${fmtAmount(tx.amount, currency)}`, txCols[5], y);
          doc.y = y + 16;
        });
      }

      // Page numbers footer
      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i += 1) {
        doc.switchToPage(i);
        doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor('#7c739e')
          .text(
            `SpendWise — Smart Financial Management System   |   Page ${i + 1} of ${range.count}`,
            startX,
            doc.page.height - 32,
            { align: 'center', width: pageWidth }
          );
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};
