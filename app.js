const STORAGE_KEY = 'madrassati_pro_v1';

const defaultData = {
  students: [
    { id: 'st1', name: 'آدم العلمي', level: 'الثالثة ابتدائي', parentPhone: '0661234567', monthlyFee: 900, paidAmount: 900, feeMonth: 'دجنبر', absences: 1 },
    { id: 'st2', name: 'سلمى بناني', level: 'الأولى إعدادي', parentPhone: '0662345678', monthlyFee: 1100, paidAmount: 500, feeMonth: 'دجنبر', absences: 0 },
    { id: 'st3', name: 'يوسف الإدريسي', level: 'الأولى ابتدائي', parentPhone: '0663456789', monthlyFee: 850, paidAmount: 0, feeMonth: 'دجنبر', absences: 3 },
    { id: 'st4', name: 'مريم التازي', level: 'الثانية ابتدائي', parentPhone: '0664567890', monthlyFee: 850, paidAmount: 850, feeMonth: 'دجنبر', absences: 0 },
    { id: 'st5', name: 'ريان المنصوري', level: 'الأولى إعدادي', parentPhone: '0665678901', monthlyFee: 1100, paidAmount: 0, feeMonth: 'دجنبر', absences: 2 }
  ],
  attendanceByDate: {},
  teachers: [
    { id: 'tc1', name: 'ذ. محمد برادة', subject: 'الرياضيات', contractType: 'شهري', baseRate: 6500, extraHours: 4, hourPrice: 120, deductions: 0, paid: true },
    { id: 'tc2', name: 'ذة. فاطمة الزهراء العلوي', subject: 'اللغة الفرنسية', contractType: 'شهري', baseRate: 6000, extraHours: 2, hourPrice: 110, deductions: 200, paid: false },
    { id: 'tc3', name: 'ذ. كريم السقاط', subject: 'اللغة الإنجليزية', contractType: 'بالساعة', baseRate: 0, extraHours: 36, hourPrice: 130, deductions: 0, paid: false }
  ],
  holidays: [
    { id: 'hl1', title: 'ذكرى تقديم وثيقة الاستقلال', type: 'عطلة وطنية', start: '2027-01-11', end: '2027-01-11' },
    { id: 'hl2', title: 'رأس السنة الأمازيغية', type: 'عطلة وطنية', start: '2027-01-14', end: '2027-01-14' },
    { id: 'hl3', title: 'عطلة منتصف السنة الدراسية', type: 'عطلة مدرسية', start: '2027-01-24', end: '2027-01-31' },
    { id: 'hl4', title: 'عطلة عيد الفطر المبارك', type: 'عطلة دينية', start: '2027-03-09', end: '2027-03-13' }
  ],
  grades: [
    { id: 'gr1', studentName: 'آدم العلمي', subject: 'الرياضيات', term: 'الدورة الأولى', score: 17.5, note: 'ممتاز ومواظب' },
    { id: 'gr2', studentName: 'سلمى بناني', subject: 'اللغة الفرنسية', term: 'الدورة الأولى', score: 15.0, note: 'جيد جداً' }
  ],
  transport: [
    { id: 'tr1', studentName: 'آدم العلمي', route: 'الخط 1 - أكدال / حسان', fee: 350, active: true },
    { id: 'tr2', studentName: 'يوسف الإدريسي', route: 'الخط 2 - حي الرياض', fee: 400, active: true }
  ]
};

let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultData, ...JSON.parse(raw) } : structuredClone(defaultData);
  } catch {
    return structuredClone(defaultData);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

const todayISO = new Date().toISOString().slice(0, 10);
const attendanceDateInput = document.getElementById('attendanceDate');
attendanceDateInput.value = todayISO;

document.getElementById('currentDateDisplay').textContent = new Date().toLocaleDateString('ar-MA', {
  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
});

// التنقل بين الأقسام
const tabTitles = {
  dashboard: 'لوحة القيادة الشاملة',
  students: 'تدبير التلاميذ والحضور اليومي',
  fees: 'تتبع الرسوم الدراسية والمدفوعات',
  teachers: 'الموارد البشرية وأجور الأساتذة',
  holidays: 'لائحة العطل المدرسية والرسمية',
  grades: 'النقط والمراقبة المستمرة',
  transport: 'إدارة النقل المدرسي'
};

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    document.getElementById('tab-' + tab).classList.add('active');
    document.getElementById('pageTitle').textContent = tabTitles[tab];
    document.getElementById('sidebar').classList.remove('open');
    renderAll();
  });
});

document.getElementById('menuToggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

function getFeeStatus(st) {
  if (st.paidAmount >= st.monthlyFee) return { code: 'paid', label: 'مسدد بالكامل', badge: 'badge-success' };
  if (st.paidAmount > 0) return { code: 'partial', label: 'دفع جزئي', badge: 'badge-warning' };
  return { code: 'unpaid', label: 'غير مسدد', badge: 'badge-danger' };
}

function calcTeacherNet(tc) {
  const base = tc.contractType === 'شهري' ? Number(tc.baseRate) : 0;
  const hoursPay = Number(tc.extraHours) * Number(tc.hourPrice);
  return Math.max(0, base + hoursPay - Number(tc.deductions));
}

function renderDashboard() {
  const totalStudents = state.students.length;
  const dateKey = attendanceDateInput.value || todayISO;
  const dayRecords = state.attendanceByDate[dateKey] || {};
  const absentToday = Object.values(dayRecords).filter(v => v === 'absent').length;
  const presentToday = Math.max(0, totalStudents - absentToday);

  const expectedFees = state.students.reduce((s, x) => s + Number(x.monthlyFee), 0);
  const collectedFees = state.students.reduce((s, x) => s + Number(x.paidAmount), 0);
  const unpaidCount = state.students.filter(x => x.paidAmount < x.monthlyFee).length;
  const totalSalaries = state.teachers.reduce((s, t) => s + calcTeacherNet(t), 0);

  document.getElementById('kpiGrid').innerHTML = `
    <div class="kpi-card">
      <div class="label">إجمالي التلاميذ</div>
      <div class="value">${totalStudents}</div>
      <div class="sub">حضور اليوم: ${presentToday} | غياب: ${absentToday}</div>
    </div>
    <div class="kpi-card">
      <div class="label">الرسوم المحصلة</div>
      <div class="value">${collectedFees.toLocaleString()} د.م</div>
      <div class="sub">من أصل ${expectedFees.toLocaleString()} د.م</div>
    </div>
    <div class="kpi-card">
      <div class="label">ملفات غير مسددة / جزئية</div>
      <div class="value">${unpaidCount}</div>
      <div class="sub">تلاميذ بحاجة لتذكير بالأداء</div>
    </div>
    <div class="kpi-card">
      <div class="label">كتلة أجور الأساتذة</div>
      <div class="value">${totalSalaries.toLocaleString()} د.م</div>
      <div class="sub">عدد الأساتذة: ${state.teachers.length}</div>
    </div>
  `;

  const unpaid = state.students.filter(x => x.paidAmount < x.monthlyFee);
  document.getElementById('unpaidSummaryList').innerHTML = unpaid.length
    ? unpaid.map(st => `
        <div class="list-item">
          <div>
            <strong>${st.name}</strong>
            <div style="font-size:0.8rem;color:#64748b">${st.level} • ${st.parentPhone}</div>
          </div>
          <span class="badge badge-danger">الباقي: ${st.monthlyFee - st.paidAmount} د.م</span>
        </div>
      `).join('')
    : '<p style="color:#166534">جميع التلاميذ مسددون لرسومهم الحالية.</p>';

  document.getElementById('upcomingHolidaysList').innerHTML = state.holidays.slice(0, 4).map(h => `
    <div class="list-item">
      <div>
        <strong>${h.title}</strong>
        <div style="font-size:0.8rem;color:#64748b">${h.start} → ${h.end}</div>
      </div>
      <span class="badge badge-warning">${h.type}</span>
    </div>
  `).join('');
}

function renderStudents() {
  const dateKey = attendanceDateInput.value || todayISO;
  const level = document.getElementById('levelFilter').value;
  const query = document.getElementById('studentSearch').value.trim().toLowerCase();
  const dayRecords = state.attendanceByDate[dateKey] || {};

  const filtered = state.students.filter(st => {
    const matchLevel = level === 'all' || st.level === level;
    const matchName = !query || st.name.toLowerCase().includes(query);
    return matchLevel && matchName;
  });

  document.getElementById('studentsTableBody').innerHTML = filtered.map(st => {
    const status = dayRecords[st.id] || 'present';
    const badgeHtml = status === 'present'
      ? '<span class="badge badge-success">حاضر</span>'
      : status === 'late'
        ? '<span class="badge badge-warning">متأخر</span>'
        : '<span class="badge badge-danger">غائب</span>';

    return `
      <tr>
        <td><strong>${st.name}</strong></td>
        <td>${st.level}</td>
        <td>${st.parentPhone}</td>
        <td>${badgeHtml}</td>
        <td>${st.absences}</td>
        <td>
          <button class="btn btn-sm badge-success" onclick="setAttendance('${st.id}', 'present')">حاضر</button>
          <button class="btn btn-sm badge-warning" onclick="setAttendance('${st.id}', 'late')">تأخر</button>
          <button class="btn btn-sm badge-danger" onclick="setAttendance('${st.id}', 'absent')">غائب</button>
        </td>
      </tr>
    `;
  }).join('');
}

window.setAttendance = function(studentId, status) {
  const dateKey = attendanceDateInput.value || todayISO;
  if (!state.attendanceByDate[dateKey]) state.attendanceByDate[dateKey] = {};
  const prev = state.attendanceByDate[dateKey][studentId] || 'present';
  state.attendanceByDate[dateKey][studentId] = status;

  const st = state.students.find(x => x.id === studentId);
  if (st) {
    if (prev !== 'absent' && status === 'absent') st.absences += 1;
    if (prev === 'absent' && status !== 'absent' && st.absences > 0) st.absences -= 1;
  }
  saveState();
  renderAll();
};

function renderFees() {
  const filter = document.getElementById('feeStatusFilter').value;
  const month = document.getElementById('feeMonthSelect').value;

  const rows = state.students.filter(st => {
    const status = getFeeStatus(st).code;
    return filter === 'all' || status === filter;
  });

  const totalCollected = state.students.reduce((s, x) => s + Number(x.paidAmount), 0);
  const totalRemaining = state.students.reduce((s, x) => s + Math.max(0, x.monthlyFee - x.paidAmount), 0);
  document.getElementById('feesSummaryPill').textContent =
    `شهر ${month}: المحصل ${totalCollected} د.م | المتبقي ${totalRemaining} د.م`;

  document.getElementById('feesTableBody').innerHTML = rows.map(st => {
    const info = getFeeStatus(st);
    const remaining = Math.max(0, st.monthlyFee - st.paidAmount);
    return `
      <tr>
        <td><strong>${st.name}</strong></td>
        <td>${st.level}</td>
        <td>${st.monthlyFee} د.م</td>
        <td>${st.paidAmount} د.م</td>
        <td>${remaining} د.م</td>
        <td><span class="badge ${info.badge}">${info.label}</span></td>
        <td>
          <button class="btn btn-sm btn-primary" onclick="markFullPaid('${st.id}')">تسديد كامل</button>
          <button class="btn btn-sm badge-warning" onclick="recordPartialFee('${st.id}')">دفعة جزئية</button>
        </td>
      </tr>
    `;
  }).join('');
}

window.markFullPaid = function(id) {
  const st = state.students.find(x => x.id === id);
  if (st) {
    st.paidAmount = st.monthlyFee;
    saveState();
    renderAll();
  }
};

window.recordPartialFee = function(id) {
  const st = state.students.find(x => x.id === id);
  if (!st) return;
  const val = prompt('أدخل المبلغ المؤدى بالدرهم (المستحق: ' + st.monthlyFee + ' د.م):', st.paidAmount);
  if (val !== null && !isNaN(Number(val))) {
    st.paidAmount = Math.max(0, Number(val));
    saveState();
    renderAll();
  }
};

function renderTeachers() {
  document.getElementById('teachersTableBody').innerHTML = state.teachers.map(tc => {
    const net = calcTeacherNet(tc);
    const rateLabel = tc.contractType === 'شهري'
      ? `${tc.baseRate} د.م/شهر`
      : `${tc.hourPrice} د.م/ساعة`;
    return `
      <tr>
        <td><strong>${tc.name}</strong></td>
        <td>${tc.subject}</td>
        <td>${tc.contractType}</td>
        <td>${rateLabel}</td>
        <td>${tc.extraHours} س (${tc.hourPrice} د.م)</td>
        <td>${tc.deductions} د.م</td>
        <td><strong>${net.toLocaleString()} د.م</strong></td>
        <td>
          <button class="btn btn-sm ${tc.paid ? 'badge-success' : 'badge-warning'}" onclick="toggleTeacherPaid('${tc.id}')">
            ${tc.paid ? 'تم الصرف ✓' : 'قيد الصرف'}
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

window.toggleTeacherPaid = function(id) {
  const tc = state.teachers.find(x => x.id === id);
  if (tc) {
    tc.paid = !tc.paid;
    saveState();
    renderAll();
  }
};

function renderHolidays() {
  document.getElementById('holidaysTableBody').innerHTML = state.holidays.map(h => {
    const days = Math.max(1, Math.round((new Date(h.end) - new Date(h.start)) / 86400000) + 1);
    return `
      <tr>
        <td><strong>${h.title}</strong></td>
        <td><span class="badge badge-warning">${h.type}</span></td>
        <td>${h.start}</td>
        <td>${h.end}</td>
        <td>${days} يوم</td>
        <td><button class="btn btn-sm badge-danger" onclick="deleteHoliday('${h.id}')">حذف</button></td>
      </tr>
    `;
  }).join('');
}

window.deleteHoliday = function(id) {
  state.holidays = state.holidays.filter(h => h.id !== id);
  saveState();
  renderAll();
};

function renderGrades() {
  document.getElementById('gradesTableBody').innerHTML = state.grades.map(g => `
    <tr>
      <td><strong>${g.studentName}</strong></td>
      <td>${g.subject}</td>
      <td>${g.term}</td>
      <td><span class="badge ${g.score >= 10 ? 'badge-success' : 'badge-danger'}">${g.score} / 20</span></td>
      <td>${g.note || '-'}</td>
    </tr>
  `).join('');
}

function renderTransport() {
  document.getElementById('transportTableBody').innerHTML = state.transport.map(tr => `
    <tr>
      <td><strong>${tr.studentName}</strong></td>
      <td>${tr.route}</td>
      <td>${tr.fee} د.م</td>
      <td><span class="badge ${tr.active ? 'badge-success' : 'badge-danger'}">${tr.active ? 'نشط' : 'موقف'}</span></td>
      <td><button class="btn btn-sm btn-primary" onclick="toggleTransport('${tr.id}')">تبديل</button></td>
    </tr>
  `).join('');
}

window.toggleTransport = function(id) {
  const tr = state.transport.find(x => x.id === id);
  if (tr) {
    tr.active = !tr.active;
    saveState();
    renderAll();
  }
};

// النوافذ المنبثقة للإضافة
const modalBackdrop = document.getElementById('modalBackdrop');
const modalForm = document.getElementById('modalForm');
const modalTitle = document.getElementById('modalTitle');

function openModal(title, fieldsHtml, onSubmit) {
  modalTitle.textContent = title;
  modalForm.innerHTML = fieldsHtml + '<button type="submit" class="btn btn-primary full-width">حفظ البيانات</button>';
  modalBackdrop.hidden = false;
  modalForm.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(modalForm);
    onSubmit(Object.fromEntries(fd.entries()));
    modalBackdrop.hidden = true;
    saveState();
    renderAll();
  };
}

document.getElementById('closeModalBtn').addEventListener('click', () => {
  modalBackdrop.hidden = true;
});

document.getElementById('openAddStudentBtn').addEventListener('click', () => {
  openModal('إضافة تلميذ جديد', `
    <div class="form-group"><label>الاسم الكامل للتلميذ</label><input name="name" class="input" required /></div>
    <div class="form-group"><label>المستوى الدراسي</label>
      <select name="level" class="input">
        <option>الأولى ابتدائي</option><option>الثانية ابتدائي</option><option>الثالثة ابتدائي</option><option>الأولى إعدادي</option>
      </select>
    </div>
    <div class="form-group"><label>هاتف ولي الأمر</label><input name="parentPhone" class="input" required /></div>
    <div class="form-group"><label>الواجب الشهري (د.م)</label><input name="monthlyFee" type="number" value="900" class="input" required /></div>
    <div class="form-group"><label>المبلغ المؤدى حالياً (د.م)</label><input name="paidAmount" type="number" value="0" class="input" required /></div>
  `, (d) => {
    state.students.push({
      id: 'st_' + Date.now(),
      name: d.name,
      level: d.level,
      parentPhone: d.parentPhone,
      monthlyFee: Number(d.monthlyFee),
      paidAmount: Number(d.paidAmount),
      feeMonth: document.getElementById('feeMonthSelect').value,
      absences: 0
    });
  });
});

document.getElementById('openAddTeacherBtn').addEventListener('click', () => {
  openModal('إضافة أستاذ جديد', `
    <div class="form-group"><label>اسم الأستاذ(ة)</label><input name="name" class="input" required /></div>
    <div class="form-group"><label>المادة</label><input name="subject" class="input" required /></div>
    <div class="form-group"><label>نظام الأجر</label>
      <select name="contractType" class="input"><option value="شهري">شهري</option><option value="بالساعة">بالساعة</option></select>
    </div>
    <div class="form-group"><label>الأجر الشهري الأساسي (0 إذا كان بالساعة)</label><input name="baseRate" type="number" value="6000" class="input" required /></div>
    <div class="form-group"><label>عدد الساعات / الساعات الإضافية</label><input name="extraHours" type="number" value="0" class="input" required /></div>
    <div class="form-group"><label>سعر الساعة (د.م)</label><input name="hourPrice" type="number" value="120" class="input" required /></div>
    <div class="form-group"><label>الخصومات (د.م)</label><input name="deductions" type="number" value="0" class="input" required /></div>
  `, (d) => {
    state.teachers.push({
      id: 'tc_' + Date.now(),
      name: d.name,
      subject: d.subject,
      contractType: d.contractType,
      baseRate: Number(d.baseRate),
      extraHours: Number(d.extraHours),
      hourPrice: Number(d.hourPrice),
      deductions: Number(d.deductions),
      paid: false
    });
  });
});

document.getElementById('openAddHolidayBtn').addEventListener('click', () => {
  openModal('إضافة عطلة مدرسية أو وطنية', `
    <div class="form-group"><label>اسم العطلة</label><input name="title" class="input" required /></div>
    <div class="form-group"><label>النوع</label>
      <select name="type" class="input"><option>عطلة مدرسية</option><option>عطلة وطنية</option><option>عطلة دينية</option></select>
    </div>
    <div class="form-group"><label>تاريخ البداية</label><input name="start" type="date" class="input" required /></div>
    <div class="form-group"><label>تاريخ النهاية</label><input name="end" type="date" class="input" required /></div>
  `, (d) => {
    state.holidays.push({ id: 'hl_' + Date.now(), title: d.title, type: d.type, start: d.start, end: d.end });
  });
});

document.getElementById('openAddGradeBtn').addEventListener('click', () => {
  openModal('تسجيل نقطة تلميذ', `
    <div class="form-group"><label>اسم التلميذ</label><input name="studentName" class="input" required /></div>
    <div class="form-group"><label>المادة</label><input name="subject" class="input" required /></div>
    <div class="form-group"><label>الدورة</label>
      <select name="term" class="input"><option>الدورة الأولى</option><option>الدورة الثانية</option></select>
    </div>
    <div class="form-group"><label>النقطة (من 20)</label><input name="score" type="number" step="0.25" min="0" max="20" class="input" required /></div>
    <div class="form-group"><label>ملاحظة</label><input name="note" class="input" /></div>
  `, (d) => {
    state.grades.push({ id: 'gr_' + Date.now(), studentName: d.studentName, subject: d.subject, term: d.term, score: Number(d.score), note: d.note });
  });
});

document.getElementById('openAddTransportBtn').addEventListener('click', () => {
  openModal('إضافة اشتراك نقل مدرسي', `
    <div class="form-group"><label>اسم التلميذ</label><input name="studentName" class="input" required /></div>
    <div class="form-group"><label>الخط / الحي</label><input name="route" class="input" required /></div>
    <div class="form-group"><label>الواجب الشهري (د.م)</label><input name="fee" type="number" value="350" class="input" required /></div>
  `, (d) => {
    state.transport.push({ id: 'tr_' + Date.now(), studentName: d.studentName, route: d.route, fee: Number(d.fee), active: true });
  });
});

// تصدير واستيراد النسخة الاحتياطية
document.getElementById('exportDataBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'madrassati-backup-' + todayISO + '.json';
  a.click();
});

document.getElementById('importDataInput').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      state = JSON.parse(reader.result);
      saveState();
      renderAll();
      alert('تم استيراد البيانات بنجاح.');
    } catch {
      alert('ملف غير صالح.');
    }
  };
  reader.readAsText(file);
});

['attendanceDate', 'levelFilter', 'studentSearch', 'feeStatusFilter', 'feeMonthSelect'].forEach(id => {
  document.getElementById(id).addEventListener('input', renderAll);
});

function renderAll() {
  renderDashboard();
  renderStudents();
  renderFees();
  renderTeachers();
  renderHolidays();
  renderGrades();
  renderTransport();
}

renderAll();