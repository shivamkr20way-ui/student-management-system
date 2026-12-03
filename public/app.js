const state = {
  token: localStorage.getItem('edutrack_token') || null,
  user: null,
  page: 1,
  pages: 1
};

const $ = (id) => document.getElementById(id);

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function show(view) {
  $('login-view').classList.toggle('hidden', view !== 'login');
  $('dashboard-view').classList.toggle('hidden', view !== 'dashboard');
}

function applyRole() {
  const isAdmin = state.user && state.user.role === 'admin';
  $('add-btn').classList.toggle('hidden', !isAdmin);
  $('actions-head').classList.toggle('hidden', !isAdmin);
  $('whoami').textContent = state.user ? `${state.user.name} (${state.user.role})` : '';
}

function filterQuery() {
  const params = new URLSearchParams();
  if ($('f-city').value.trim()) params.set('city', $('f-city').value.trim());
  if ($('f-dept').value.trim()) params.set('department', $('f-dept').value.trim());
  if ($('f-marks').value !== '') params.set('marksGt', $('f-marks').value);
  if ($('f-minage').value !== '') params.set('minAge', $('f-minage').value);
  if ($('f-maxage').value !== '') params.set('maxAge', $('f-maxage').value);
  if ($('f-sort').value) params.set('sort', $('f-sort').value);
  params.set('page', state.page);
  params.set('limit', 10);
  return params.toString();
}

async function loadStudents() {
  $('dashboard-error').textContent = '';
  try {
    const data = await api(`/api/students?${filterQuery()}`);
    state.pages = data.pagination.pages || 1;
    const body = $('students-body');
    body.innerHTML = '';
    const isAdmin = state.user && state.user.role === 'admin';
    for (const s of data.students) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${escapeHtml(s.name)}</td><td>${escapeHtml(s.email)}</td><td>${s.age}</td>` +
        `<td>${s.marks}</td><td>${escapeHtml(s.city)}</td><td>${escapeHtml(s.department)}</td>`;
      if (isAdmin) {
        const td = document.createElement('td');
        const edit = document.createElement('button');
        edit.textContent = 'Edit';
        edit.className = 'ghost';
        edit.onclick = () => openModal(s);
        const del = document.createElement('button');
        del.textContent = 'Delete';
        del.className = 'danger';
        del.onclick = () => removeStudent(s);
        td.append(edit, ' ', del);
        tr.appendChild(td);
      }
      body.appendChild(tr);
    }
    if (data.students.length === 0) {
      body.innerHTML = '<tr><td colspan="7" class="empty">No students match.</td></tr>';
    }
    $('page-info').textContent = `Page ${data.pagination.page} of ${state.pages} (${data.pagination.total} students)`;
    $('prev-page').disabled = data.pagination.page <= 1;
    $('next-page').disabled = data.pagination.page >= state.pages;
  } catch (err) {
    $('dashboard-error').textContent = err.message;
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function openModal(student) {
  $('modal-title').textContent = student ? 'Edit student' : 'Add student';
  $('s-id').value = student ? student._id : '';
  $('s-name').value = student ? student.name : '';
  $('s-email').value = student ? student.email : '';
  $('s-age').value = student ? student.age : '';
  $('s-marks').value = student ? student.marks : '';
  $('s-city').value = student ? student.city : '';
  $('s-department').value = student ? student.department : '';
  $('modal-error').textContent = '';
  $('modal').classList.remove('hidden');
}

function closeModal() {
  $('modal').classList.add('hidden');
}

async function removeStudent(student) {
  if (!confirm(`Delete ${student.name}?`)) return;
  try {
    await api(`/api/students/${student._id}`, { method: 'DELETE' });
    loadStudents();
  } catch (err) {
    $('dashboard-error').textContent = err.message;
  }
}

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('login-error').textContent = '';
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: $('login-email').value, password: $('login-password').value })
    });
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem('edutrack_token', data.token);
    applyRole();
    show('dashboard');
    loadStudents();
  } catch (err) {
    $('login-error').textContent = err.message;
  }
});

$('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('register-msg').textContent = '';
  try {
    await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: $('reg-name').value, email: $('reg-email').value, password: $('reg-password').value })
    });
    $('register-msg').textContent = 'Account created. You can log in now.';
  } catch (err) {
    $('register-msg').textContent = err.message;
  }
});

$('student-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('modal-error').textContent = '';
  const id = $('s-id').value;
  const payload = {
    name: $('s-name').value,
    email: $('s-email').value,
    age: Number($('s-age').value),
    marks: Number($('s-marks').value),
    city: $('s-city').value,
    department: $('s-department').value
  };
  try {
    if (id) {
      await api(`/api/students/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await api('/api/students', { method: 'POST', body: JSON.stringify(payload) });
    }
    closeModal();
    loadStudents();
  } catch (err) {
    $('modal-error').textContent = err.message;
  }
});

$('add-btn').addEventListener('click', () => openModal(null));
$('modal-cancel').addEventListener('click', closeModal);
$('apply-filters').addEventListener('click', () => { state.page = 1; loadStudents(); });
$('clear-filters').addEventListener('click', () => {
  for (const id of ['f-city', 'f-dept', 'f-marks', 'f-minage', 'f-maxage']) $(id).value = '';
  $('f-sort').value = '';
  state.page = 1;
  loadStudents();
});
$('prev-page').addEventListener('click', () => { if (state.page > 1) { state.page--; loadStudents(); } });
$('next-page').addEventListener('click', () => { if (state.page < state.pages) { state.page++; loadStudents(); } });
$('logout-btn').addEventListener('click', () => {
  localStorage.removeItem('edutrack_token');
  state.token = null;
  state.user = null;
  show('login');
});

// Restore an existing session on load.
(async () => {
  if (!state.token) return show('login');
  try {
    const data = await api('/api/auth/me');
    state.user = data.user;
    applyRole();
    show('dashboard');
    loadStudents();
  } catch {
    localStorage.removeItem('edutrack_token');
    state.token = null;
    show('login');
  }
})();
