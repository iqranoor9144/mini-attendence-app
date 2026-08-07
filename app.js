// ================================
// SMIT Attendance Portal - JavaScript
// ================================

// ============================================================
//  FIREBASE CONFIG — REPLACE WITH YOUR OWN
// ============================================================
const firebaseConfig = {
    apiKey: "AIzaSyBtTToxxWxR_HPU_TrlrtHNV3-qyiBuyaU",
    authDomain: "mini-attendence-app-2cbf4.firebaseapp.com",
    databaseURL: "https://mini-attendence-app-2cbf4-default-rtdb.firebaseio.com",
    projectId: "mini-attendence-app-2cbf4",
    storageBucket: "mini-attendence-app-2cbf4.firebasestorage.app",
    messagingSenderId: "193822192031",
    appId: "1:193822192031:web:739af1770d9b3099e08daa",
    measurementId: "G-FRMCTM7JVF"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.database();

// ============================================================
//  GLOBALS
// ============================================================
const ADMIN_PASSWORD = 'smit123';
let selectedClassId = null;
let allClasses = [];
let allStudents = [];
let allAttendance = {};
let currentUser = null;
let tempPhotoDataURL = null;

// DOM refs
const $ = (id) => document.getElementById(id);
const mainApp = $('mainApp');
const authPage = $('authPage');
const spinner = $('spinnerOverlay');

const classTableBody = $('classTableBody');
const filterClassSelect = $('filterClassSelect');
const studentTableBody = $('studentTableBody');
const rollInput = $('rollInput');
const attendanceStatusSelect = $('attendanceStatusSelect');
const idCardName = $('idCardName');
const idCardRoll = $('idCardRoll');
const idCardFather = $('idCardFather');
const idCardCnic = $('idCardCnic');
const idCardContact = $('idCardContact');
const idCardCourse = $('idCardCourse');
const idCardPic = $('idCardPic');
const statsSummary = $('statsSummary');
const sectionHistoryList = $('sectionHistoryList');
const studentClassSelect = $('studentClassSelect');
const transferStudentSelect = $('transferStudentSelect');
const photoFileInput = $('photoFileInput');
const photoPreview = $('photoPreview');
const studentPicInput = $('studentPic');
const adminEmailDisplay = $('adminEmailDisplay');
const adminEmailBadge = $('adminEmailBadge');

// Auth form refs
const loginForm = $('loginForm');
const signupForm = $('signupForm');
const loginEmail = $('loginEmail');
const loginPassword = $('loginPassword');
const signupEmail = $('signupEmail');
const signupPassword = $('signupPassword');
const authError = $('authError');
const showSignupToggle = $('showSignupToggle');
const showLoginToggle = $('showLoginToggle');
const authSubtitle = $('authSubtitle');

// Modal refs
const classModal = new bootstrap.Modal(document.getElementById('classModal'));
const studentModal = new bootstrap.Modal(document.getElementById('studentModal'));
const transferModal = new bootstrap.Modal(document.getElementById('transferModal'));

// ============================================================
//  AUTH FUNCTIONS
// ============================================================

function showAuthError(msg) {
    authError.textContent = msg;
    authError.style.display = 'block';
    setTimeout(() => { authError.style.display = 'none'; }, 5000);
}

function toggleAuthForms(showLogin) {
    loginForm.style.display = showLogin ? 'block' : 'none';
    signupForm.style.display = showLogin ? 'none' : 'block';
    authSubtitle.textContent = showLogin ? 'Sign in to manage attendance' : 'Create a new admin account';
}

showSignupToggle.addEventListener('click', () => toggleAuthForms(false));
showLoginToggle.addEventListener('click', () => toggleAuthForms(true));

// Login
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = loginEmail.value.trim();
    const pass = loginPassword.value.trim();
    if (!email || !pass) { showAuthError('Please fill in all fields.'); return; }
    spinner.classList.add('show');
    try {
        await auth.signInWithEmailAndPassword(email, pass);
    } catch (err) {
        spinner.classList.remove('show');
        showAuthError(err.message);
    }
});

// Signup
signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = signupEmail.value.trim();
    const pass = signupPassword.value.trim();
    if (!email || !pass) { showAuthError('Please fill in all fields.'); return; }
    if (pass.length < 6) { showAuthError('Password must be at least 6 characters.'); return; }
    spinner.classList.add('show');
    try {
        await auth.createUserWithEmailAndPassword(email, pass);
    } catch (err) {
        spinner.classList.remove('show');
        showAuthError(err.message);
    }
});

// Sign out
$('signOutBtn').addEventListener('click', async () => {
    await auth.signOut();
});

// Auth state listener
auth.onAuthStateChanged((user) => {
    spinner.classList.remove('show');
    if (user) {
        currentUser = user;
        mainApp.style.display = 'block';
        authPage.style.display = 'none';
        adminEmailDisplay.textContent = user.email;
        adminEmailBadge.textContent = 'Admin · ' + user.email;
        listenToClasses();
        listenToStudents();
        listenToAttendance();
    } else {
        currentUser = null;
        mainApp.style.display = 'none';
        authPage.style.display = 'flex';
        toggleAuthForms(true);
        allClasses = [];
        allStudents = [];
        allAttendance = {};
        renderClasses();
        renderStudents();
        updateIdCard(null);
        updateStats();
        updateSectionHistory();
    }
});

// ============================================================
//  FIREBASE DATA LISTENERS
// ============================================================

function listenToClasses() {
    db.ref('classes').on('value', (snap) => {
        const data = snap.val();
        allClasses = [];
        if (data) {
            Object.keys(data).forEach(key => {
                allClasses.push({ ...data[key], firebaseKey: key });
            });
        }
        if (!selectedClassId && allClasses.length > 0) {
            selectedClassId = allClasses[0].id;
        }
        renderClasses();
        renderStudents();
        populateSelects();
        updateStats();
        updateSectionHistory();
        const roll = rollInput.value.trim();
        if (roll) {
            const student = allStudents.find(s => s.roll === roll && s.classId === selectedClassId);
            if (student) updateIdCard(student);
        }
    });
}

function listenToStudents() {
    db.ref('students').on('value', (snap) => {
        const data = snap.val();
        allStudents = [];
        if (data) {
            Object.keys(data).forEach(key => {
                allStudents.push({ ...data[key], firebaseKey: key });
            });
        }
        renderStudents();
        populateSelects();
        updateStats();
        const roll = rollInput.value.trim();
        if (roll) {
            const student = allStudents.find(s => s.roll === roll && s.classId === selectedClassId);
            if (student) updateIdCard(student);
            else updateIdCard(null);
        }
        updateSectionHistory();
    });
}

function listenToAttendance() {
    db.ref('attendance').on('value', (snap) => {
        const data = snap.val();
        allAttendance = {};
        if (data) {
            Object.keys(data).forEach(key => {
                allAttendance[key] = data[key];
            });
        }
        updateStats();
    });
}

// ============================================================
//  AUTO-MARK ABSENT
// ============================================================

async function autoMarkAbsentForClass(classId) {
    if (!classId) return;
    const today = new Date().toISOString().slice(0, 10);
    const classStudents = allStudents.filter(s => s.classId === classId);
    if (!classStudents.length) return;
    let markedCount = 0;
    for (const student of classStudents) {
        const key = classId + '_' + student.roll + '_' + today;
        if (!allAttendance[key]) {
            try {
                await db.ref('attendance/' + key).set({
                    status: 'Absent',
                    timestamp: new Date().toISOString(),
                    markedBy: 'system'
                });
                markedCount++;
            } catch (e) {
                console.error('Auto-mark absent failed for', student.roll, e);
            }
        }
    }
    if (markedCount > 0) {
        console.log(`Auto-marked ${markedCount} students absent for class ${classId} today.`);
    }
}

// ============================================================
//  RENDER FUNCTIONS
// ============================================================

function renderClasses() {
    if (!allClasses.length) {
        classTableBody.innerHTML = `<tr><td colspan="8" class="text-center text-muted small">No classes yet. Add one!</td></tr>`;
        return;
    }

    classTableBody.innerHTML = allClasses.map(cls => {
        const isSelected = selectedClassId === cls.id;
        return `
            <tr class="class-row ${isSelected ? 'table-primary' : ''}" data-id="${cls.id}" style="cursor:pointer;">
                <td><strong>${cls.id}</strong></td>
                <td>${cls.course || '—'}</td>
                <td><span class="badge bg-light text-dark">${cls.section || '—'}</span></td>
                <td>${cls.teacher || '—'}</td>
                <td>${cls.timings || '—'}</td>
                <td>${cls.schedule || '—'}</td>
                <td>${cls.batch || '—'}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary edit-class-btn" data-id="${cls.id}" title="Edit"><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-sm btn-outline-danger delete-class-btn" data-id="${cls.id}" title="Delete"><i class="bi bi-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('');

    // Row click -> select class
    document.querySelectorAll('.class-row').forEach(row => {
        row.addEventListener('click', function(e) {
            // Don't trigger if clicking on a button
            if (e.target.closest('button')) return;
            const id = this.dataset.id;
            selectedClassId = id;
            renderClasses();
            renderStudents();
            updateIdCard(null);
            updateStats();
            updateSectionHistory();
            populateSelects();
            autoMarkAbsentForClass(selectedClassId);
        });
    });

    // Edit buttons
    document.querySelectorAll('.edit-class-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const id = this.dataset.id;
            openClassEditModal(id);
        });
    });

    // Delete buttons
    document.querySelectorAll('.delete-class-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const id = this.dataset.id;
            deleteClass(id);
        });
    });
}

function populateSelects() {
    // Filter class select
    filterClassSelect.innerHTML =
        `<option value="all">All classes</option>` +
        allClasses.map(c => `<option value="${c.id}">${c.id}</option>`).join('');
    filterClassSelect.value = 'all';

    // Student modal class select
    studentClassSelect.innerHTML =
        allClasses.map(c => `<option value="${c.id}">${c.id}</option>`).join('');

    // Transfer student select
    transferStudentSelect.innerHTML =
        allStudents.map(s => `<option value="${s.roll}">${s.roll} - ${s.name}</option>`).join('');
}

function renderStudents() {
    const filter = filterClassSelect.value;
    let filtered = allStudents;
    if (filter !== 'all') filtered = allStudents.filter(s => s.classId === filter);
    else if (selectedClassId) filtered = allStudents.filter(s => s.classId === selectedClassId);

    if (!filtered.length) {
        studentTableBody.innerHTML =
            `<tr><td colspan="9" class="text-center text-muted small">No students in this class.</td></tr>`;
        return;
    }

    studentTableBody.innerHTML = filtered.map(s => `
        <tr>
            <td><img src="${s.pic || 'https://ui-avatars.com/api/?name=Student'}" class="student-list-pic" onerror="this.src='https://ui-avatars.com/api/?name=Student'" /></td>
            <td><strong>${s.roll}</strong></td>
            <td>${s.name}</td>
            <td>${s.father || '—'}</td>
            <td>${s.contact || '—'}</td>
            <td>${s.cnic || '—'}</td>
            <td>${s.course || '—'}</td>
            <td><span class="badge bg-light text-dark">${s.classId}</span></td>
            <td>
                <button class="btn btn-sm btn-outline-primary edit-student-btn" data-roll="${s.roll}" title="Edit"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-outline-danger delete-student-btn" data-roll="${s.roll}" title="Delete"><i class="bi bi-trash"></i></button>
                <button class="btn btn-sm btn-outline-secondary view-student-btn" data-roll="${s.roll}" title="View ID Card"><i class="bi bi-eye"></i></button>
            </td>
        </tr>
    `).join('');

    // Edit buttons
    document.querySelectorAll('.edit-student-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const roll = this.dataset.roll;
            openStudentEditModal(roll);
        });
    });

    // Delete buttons
    document.querySelectorAll('.delete-student-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const roll = this.dataset.roll;
            deleteStudent(roll);
        });
    });

    // View buttons
    document.querySelectorAll('.view-student-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const roll = this.dataset.roll;
            const student = allStudents.find(s => s.roll === roll);
            if (student) {
                updateIdCard(student);
                rollInput.value = roll;
                updateSectionHistory();
            }
        });
    });
}

function updateIdCard(student) {
    if (!student) {
        idCardName.innerText = '——';
        idCardRoll.innerText = 'Roll #';
        idCardFather.innerText = '—';
        idCardCnic.innerText = '—';
        idCardContact.innerText = '—';
        idCardCourse.innerText = '—';
        idCardPic.innerHTML = '<i class="bi bi-person"></i>';
        return;
    }
    idCardName.innerText = student.name;
    idCardRoll.innerText = 'Roll # ' + student.roll;
    idCardFather.innerText = student.father || '—';
    idCardCnic.innerText = student.cnic || '—';
    idCardContact.innerText = student.contact || '—';
    idCardCourse.innerText = student.course || '—';
    const picUrl = student.pic || 'https://ui-avatars.com/api/?name=Student';
    idCardPic.innerHTML =
        `<img src="${picUrl}" class="student-pic" onerror="this.src='https://ui-avatars.com/api/?name=Student'" />`;
}

function updateStats() {
    if (!selectedClassId || !allClasses.length) {
        statsSummary.innerText = 'Select a class to view stats.';
        return;
    }
    const classStudents = allStudents.filter(s => s.classId === selectedClassId);
    const total = classStudents.length;
    if (!total) {
        statsSummary.innerHTML = `<div class="text-muted small">No students in this class.</div>`;
        return;
    }
    const today = new Date().toISOString().slice(0, 10);
    let present = 0,
        absent = 0,
        late = 0,
        leave = 0;
    classStudents.forEach(s => {
        const key = selectedClassId + '_' + s.roll + '_' + today;
        const rec = allAttendance[key];
        if (rec) {
            if (rec.status === 'Present') present++;
            else if (rec.status === 'Absent') absent++;
            else if (rec.status === 'Late') late++;
            else if (rec.status === 'Leave') leave++;
        } else absent++;
    });
    statsSummary.innerHTML = `
        <div class="d-flex justify-content-between"><span>Present</span><strong>${present}</strong></div>
        <div class="d-flex justify-content-between"><span>Absent</span><strong>${absent}</strong></div>
        <div class="d-flex justify-content-between"><span>Late</span><strong>${late}</strong></div>
        <div class="d-flex justify-content-between"><span>Leave</span><strong>${leave}</strong></div>
        <div class="d-flex justify-content-between border-top pt-1 mt-1"><span>Total</span><strong>${total}</strong></div>
    `;
}

function updateSectionHistory() {
    const roll = rollInput.value.trim();
    if (!roll) {
        sectionHistoryList.innerHTML = 'Enter a roll number to see history.';
        return;
    }
    const student = allStudents.find(s => s.roll === roll);
    if (!student) {
        sectionHistoryList.innerHTML = 'Student not found.';
        return;
    }
    const history = student.sectionHistory || [student.classId];
    sectionHistoryList.innerHTML = history.map((sec, idx) =>
        `<div class="d-flex justify-content-between"><span>Section ${sec}</span><span class="text-muted">${idx === history.length - 1 ? 'current' : 'previous'}</span></div>`
    ).join('');
}

// ============================================================
//  CLASS CRUD
// ============================================================

function openClassEditModal(classId) {
    const cls = allClasses.find(c => c.id === classId);
    if (!cls) { alert('Class not found.'); return; }

    document.getElementById('classModalTitle').textContent = 'Edit Class';
    document.getElementById('classEditKey').value = cls.firebaseKey || cls.id;
    document.getElementById('classIdInput').value = cls.id;
    document.getElementById('classIdInput').disabled = true; // ID is the key, don't allow edit
    document.getElementById('classTimingInput').value = cls.timings || '';
    document.getElementById('classScheduleInput').value = cls.schedule || '';
    document.getElementById('classTeacherInput').value = cls.teacher || '';
    document.getElementById('classSectionInput').value = cls.section || '';
    document.getElementById('classCourseInput').value = cls.course || '';
    document.getElementById('classBatchInput').value = cls.batch || '';
    document.getElementById('saveClassBtn').textContent = 'Update Class';

    classModal.show();
}

function resetClassModal() {
    document.getElementById('classModalTitle').textContent = 'Add Class';
    document.getElementById('classEditKey').value = '';
    document.getElementById('classIdInput').value = '';
    document.getElementById('classIdInput').disabled = false;
    document.getElementById('classTimingInput').value = '';
    document.getElementById('classScheduleInput').value = '';
    document.getElementById('classTeacherInput').value = '';
    document.getElementById('classSectionInput').value = '';
    document.getElementById('classCourseInput').value = '';
    document.getElementById('classBatchInput').value = '';
    document.getElementById('saveClassBtn').textContent = 'Save class';
}

// Add class button
document.getElementById('addClassBtn').addEventListener('click', resetClassModal);

// Save class (Add or Edit)
async function saveClass() {
    const editKey = document.getElementById('classEditKey').value;
    const id = document.getElementById('classIdInput').value.trim();
    const timings = document.getElementById('classTimingInput').value.trim();
    const schedule = document.getElementById('classScheduleInput').value.trim();
    const teacher = document.getElementById('classTeacherInput').value.trim();
    const section = document.getElementById('classSectionInput').value.trim();
    const course = document.getElementById('classCourseInput').value.trim();
    const batch = document.getElementById('classBatchInput').value.trim();

    if (!id || !timings || !section || !course) {
        alert('Fill required fields (ID, timings, section, course).');
        return;
    }

    // If adding new, check for duplicate ID
    if (!editKey) {
        if (allClasses.find(c => c.id === id)) {
            alert('Class ID exists. Use unique.');
            return;
        }
    }

    const classData = { id, timings, schedule, teacher, section, course, batch };

    spinner.classList.add('show');
    try {
        if (editKey) {
            // Update existing
            await db.ref('classes/' + editKey).update(classData);
        } else {
            // Add new
            await db.ref('classes/' + id).set(classData);
        }
        spinner.classList.remove('show');
        classModal.hide();
        resetClassModal();
        alert(editKey ? 'Class updated.' : 'Class added.');
    } catch (err) {
        spinner.classList.remove('show');
        alert('Error: ' + err.message);
    }
}

document.getElementById('saveClassBtn').addEventListener('click', saveClass);

// Delete class
async function deleteClass(classId) {
    const cls = allClasses.find(c => c.id === classId);
    if (!cls) return;
    if (!confirm(`Are you sure you want to delete class "${classId}"? This will also remove all students assigned to this class.`)) return;

    const pwd = prompt('Enter admin password to delete this class:');
    if (pwd !== ADMIN_PASSWORD) { alert('Incorrect password.'); return; }

    spinner.classList.add('show');
    try {
        // Delete the class
        await db.ref('classes/' + (cls.firebaseKey || cls.id)).remove();

        // Also remove all students in this class
        const studentsToRemove = allStudents.filter(s => s.classId === classId);
        for (const student of studentsToRemove) {
            if (student.firebaseKey) {
                await db.ref('students/' + student.firebaseKey).remove();
            } else {
                await db.ref('students/' + student.roll).remove();
            }
        }

        // If selected class was deleted, clear selection
        if (selectedClassId === classId) {
            selectedClassId = allClasses.filter(c => c.id !== classId).length > 0 ?
                allClasses.filter(c => c.id !== classId)[0]?.id : null;
        }

        spinner.classList.remove('show');
        alert('Class and its students deleted.');
    } catch (err) {
        spinner.classList.remove('show');
        alert('Error: ' + err.message);
    }
}

// ============================================================
//  STUDENT CRUD
// ============================================================

function openStudentEditModal(roll) {
    const student = allStudents.find(s => s.roll === roll);
    if (!student) { alert('Student not found.'); return; }

    document.getElementById('studentModalTitle').textContent = 'Edit Student';
    document.getElementById('studentEditKey').value = student.firebaseKey || student.roll;
    document.getElementById('studentRoll').value = student.roll;
    document.getElementById('studentRoll').disabled = true; // Roll is the key
    document.getElementById('studentName').value = student.name || '';
    document.getElementById('studentFather').value = student.father || '';
    document.getElementById('studentContact').value = student.contact || '';
    document.getElementById('studentCnic').value = student.cnic || '';
    document.getElementById('studentCourse').value = student.course || '';
    studentPicInput.value = student.pic || 'https://ui-avatars.com/api/?name=Student&background=6c5ce7&size=128';
    photoPreview.src = student.pic || 'https://ui-avatars.com/api/?name=Student&background=6c5ce7&size=128';
    document.getElementById('studentClassSelect').value = student.classId || '';
    document.getElementById('saveStudentBtn').textContent = 'Update Student';

    studentModal.show();
}

function resetStudentModal() {
    document.getElementById('studentModalTitle').textContent = 'Add Student';
    document.getElementById('studentEditKey').value = '';
    document.getElementById('studentRoll').value = '';
    document.getElementById('studentRoll').disabled = false;
    document.getElementById('studentName').value = '';
    document.getElementById('studentFather').value = '';
    document.getElementById('studentContact').value = '';
    document.getElementById('studentCnic').value = '';
    document.getElementById('studentCourse').value = '';
    studentPicInput.value = 'https://ui-avatars.com/api/?name=Student&background=6c5ce7&size=128';
    photoPreview.src = 'https://ui-avatars.com/api/?name=Student&background=6c5ce7&size=128';
    tempPhotoDataURL = null;
    document.getElementById('saveStudentBtn').textContent = 'Add Student';
}

document.getElementById('addStudentBtn').addEventListener('click', resetStudentModal);

// Save student (Add or Edit)
async function saveStudent() {
    const editKey = document.getElementById('studentEditKey').value;
    const roll = document.getElementById('studentRoll').value.trim();
    const name = document.getElementById('studentName').value.trim();
    const father = document.getElementById('studentFather').value.trim();
    const contact = document.getElementById('studentContact').value.trim();
    const cnic = document.getElementById('studentCnic').value.trim();
    const course = document.getElementById('studentCourse').value.trim();
    const classId = document.getElementById('studentClassSelect').value;
    const pic = studentPicInput.value.trim() || 'https://ui-avatars.com/api/?name=Student&background=6c5ce7&size=128';

    if (!roll || !name || !father || !contact || !cnic || !course || !classId) {
        alert('All fields required.');
        return;
    }

    // If adding new, check for duplicate roll
    if (!editKey) {
        if (allStudents.find(s => s.roll === roll)) {
            alert('Roll number exists.');
            return;
        }
    }

    const section = allClasses.find(c => c.id === classId)?.section || '';
    const studentData = {
        roll,
        name,
        father,
        contact,
        cnic,
        course,
        classId,
        pic,
        sectionHistory: editKey ?
            (allStudents.find(s => s.roll === roll)?.sectionHistory || [section]) :
            [section]
    };

    spinner.classList.add('show');
    try {
        if (editKey) {
            // Update existing
            await db.ref('students/' + editKey).update(studentData);
        } else {
            // Add new
            await db.ref('students/' + roll).set(studentData);
        }
        spinner.classList.remove('show');
        studentModal.hide();
        resetStudentModal();
        alert(editKey ? 'Student updated.' : 'Student added.');
    } catch (err) {
        spinner.classList.remove('show');
        alert('Error: ' + err.message);
    }
}

document.getElementById('saveStudentBtn').addEventListener('click', saveStudent);

// Delete student
async function deleteStudent(roll) {
    const student = allStudents.find(s => s.roll === roll);
    if (!student) return;
    if (!confirm(`Are you sure you want to delete student "${roll} - ${student.name}"?`)) return;

    const pwd = prompt('Enter admin password to delete this student:');
    if (pwd !== ADMIN_PASSWORD) { alert('Incorrect password.'); return; }

    spinner.classList.add('show');
    try {
        const key = student.firebaseKey || student.roll;
        await db.ref('students/' + key).remove();

        // Also remove attendance records for this student
        const today = new Date().toISOString().slice(0, 10);
        const attKey = student.classId + '_' + roll + '_' + today;
        await db.ref('attendance/' + attKey).remove();

        spinner.classList.remove('show');
        alert('Student deleted.');
    } catch (err) {
        spinner.classList.remove('show');
        alert('Error: ' + err.message);
    }
}

// ============================================================
//  ATTENDANCE MARKING
// ============================================================

async function markAttendance() {
    const roll = rollInput.value.trim();
    if (!roll) { alert('Enter a roll number.'); return; }
    if (!selectedClassId) { alert('Select a class first.'); return; }

    const student = allStudents.find(s => s.roll === roll && s.classId === selectedClassId);
    if (!student) { alert('Student not found in current class.'); return; }

    let status = attendanceStatusSelect.value;
    const today = new Date().toISOString().slice(0, 10);
    const key = selectedClassId + '_' + roll + '_' + today;

    // Auto-late simulation (10 min after class start time)
    const now = new Date();
    const classStart = new Date();
    // Try to parse class timings
    const cls = allClasses.find(c => c.id === selectedClassId);
    let classHour = 9,
        classMinute = 0;
    if (cls && cls.timings) {
        const parts = cls.timings.split('-');
        if (parts.length === 2) {
            const start = parts[0].trim();
            const [h, m] = start.split(':').map(Number);
            if (!isNaN(h) && !isNaN(m)) {
                classHour = h;
                classMinute = m || 0;
            }
        }
    }
    classStart.setHours(classHour, classMinute, 0, 0);
    const diff = (now - classStart) / 60000;
    if (diff > 10 && status === 'Present') {
        status = 'Late';
        attendanceStatusSelect.value = 'Late';
        alert('Auto-marked as Late (after 10min).');
    }

    const existing = allAttendance[key];
    if (existing && existing.status !== status) {
        if (['Late', 'Leave', 'Absent'].includes(status) || ['Late', 'Leave', 'Absent'].includes(existing.status)) {
            const pwd = prompt('Enter admin password to change status:');
            if (pwd !== ADMIN_PASSWORD) {
                alert('Incorrect password. Status not changed.');
                return;
            }
        }
    } else if (['Late', 'Leave', 'Absent'].includes(status) && !existing) {
        const pwd = prompt('Enter admin password to mark as ' + status + ':');
        if (pwd !== ADMIN_PASSWORD) {
            alert('Incorrect password. Status not changed.');
            return;
        }
    }

    spinner.classList.add('show');
    try {
        await db.ref('attendance/' + key).set({
            status: status,
            timestamp: now.toISOString(),
            markedBy: currentUser ? currentUser.email : 'admin'
        });
        spinner.classList.remove('show');
        alert(`Attendance marked for ${student.name} as ${status}`);
    } catch (err) {
        spinner.classList.remove('show');
        alert('Error saving attendance: ' + err.message);
    }
}

// ============================================================
//  REVIEW ATTENDANCE
// ============================================================

function reviewAttendance() {
    const roll = rollInput.value.trim();
    if (!roll) { alert('Enter a roll to review.'); return; }
    const student = allStudents.find(s => s.roll === roll);
    if (!student) { alert('Student not found.'); return; }
    const today = new Date().toISOString().slice(0, 10);
    const key = selectedClassId + '_' + roll + '_' + today;
    const rec = allAttendance[key];
    if (rec) {
        alert(`Attendance for ${student.name} (${roll}) today: ${rec.status} at ${rec.timestamp}`);
    } else {
        alert(`No record for ${student.name} today. (auto absent)`);
    }
}

// ============================================================
//  MARK ALL ABSENT
// ============================================================

document.getElementById('markAllAbsentBtn').addEventListener('click', async function() {
    if (!selectedClassId) { alert('Select a class first.'); return; }
    const pwd = prompt('Enter admin password to mark all unmarked students as Absent:');
    if (pwd !== ADMIN_PASSWORD) { alert('Incorrect password.'); return; }
    spinner.classList.add('show');
    await autoMarkAbsentForClass(selectedClassId);
    spinner.classList.remove('show');
    alert('All unmarked students marked as Absent.');
});

// ============================================================
//  TRANSFER SECTION
// ============================================================

async function transferStudent() {
    const roll = transferStudentSelect.value;
    const newSection = document.getElementById('transferNewSection').value.trim();
    if (!roll || !newSection) { alert('Select student and new section.'); return; }
    const student = allStudents.find(s => s.roll === roll);
    if (!student) { alert('Student not found.'); return; }

    const pwd = prompt('Enter admin password to transfer section:');
    if (pwd !== ADMIN_PASSWORD) { alert('Incorrect password.'); return; }

    const targetClass = allClasses.find(c => c.section === newSection);
    if (!targetClass) { alert('Section not found. Create class first.'); return; }

    const history = student.sectionHistory || [student.classId];
    history.push(targetClass.id);

    spinner.classList.add('show');
    try {
        const key = student.firebaseKey || student.roll;
        await db.ref('students/' + key).update({
            classId: targetClass.id,
            sectionHistory: history
        });
        spinner.classList.remove('show');
        alert(`Transferred ${student.name} to section ${newSection}`);
        document.getElementById('transferNewSection').value = '';
    } catch (err) {
        spinner.classList.remove('show');
        alert('Transfer failed: ' + err.message);
    }
}

document.getElementById('transferSectionBtn').addEventListener('click', function() {
    transferModal.show();
});
document.getElementById('confirmTransferBtn').addEventListener('click', transferStudent);

// ============================================================
//  PHOTO UPLOAD
// ============================================================

photoFileInput.addEventListener('change', function(e) {
    const file = this.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
            tempPhotoDataURL = event.target.result;
            photoPreview.src = tempPhotoDataURL;
            studentPicInput.value = tempPhotoDataURL;
        };
        reader.readAsDataURL(file);
    }
});

studentPicInput.addEventListener('input', function() {
    photoPreview.src = this.value || 'https://ui-avatars.com/api/?name=Student&background=6c5ce7&size=128';
    tempPhotoDataURL = this.value;
});

// ============================================================
//  FILTER CHANGE
// ============================================================

filterClassSelect.addEventListener('change', renderStudents);

// ============================================================
//  ROLL INPUT → UPDATE ID CARD + HISTORY
// ============================================================

rollInput.addEventListener('input', function() {
    const roll = this.value.trim();
    if (!roll) {
        updateIdCard(null);
        sectionHistoryList.innerHTML = 'Enter a roll number to see history.';
        return;
    }
    const student = allStudents.find(s => s.roll === roll && s.classId === selectedClassId);
    if (student) {
        updateIdCard(student);
        updateSectionHistory();
    } else {
        updateIdCard(null);
        sectionHistoryList.innerHTML = 'Student not found in this class.';
    }
});

// ============================================================
//  EVENT BINDINGS
// ============================================================

document.getElementById('markAttendanceBtn').addEventListener('click', markAttendance);
document.getElementById('reviewAttendanceBtn').addEventListener('click', reviewAttendance);

// Reset modals when hidden
document.getElementById('classModal').addEventListener('hidden.bs.modal', resetClassModal);
document.getElementById('studentModal').addEventListener('hidden.bs.modal', resetStudentModal);

// ============================================================
//  INITIAL SETUP
// ============================================================

authPage.style.display = 'flex';
mainApp.style.display = 'none';
toggleAuthForms(true);

console.log('SMIT Attendance Portal with Firebase initialized.');
console.log('⚠️ Replace firebaseConfig with your own credentials.');