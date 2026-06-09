const App = (() => {
  const STORAGE = {
    users: 'yse_users',
    mechanics: 'yse_mechanics',
    requests: 'yse_requests',
    currentUser: 'yse_current_user',
    currentRole: 'yse_current_role',
  };

  const ADMIN_CREDENTIALS = {
    email: 'admin@yse.com',
    password: 'admin123',
    name: 'YSE Admin',
    role: 'Admin',
  };

  const qs = (selector, root = document) => root.querySelector(selector);
  const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const parseJSON = (value, fallback) => {
    if (value === null || value === undefined || value === '') {
      return fallback;
    }
    try { return JSON.parse(value); } catch { return fallback; }
  };

  const getStorage = (key) => parseJSON(localStorage.getItem(key), []);
  const setStorage = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const getSession = () => parseJSON(localStorage.getItem(STORAGE.currentUser), null);
  const setSession = (session) => {
    localStorage.setItem(STORAGE.currentUser, JSON.stringify(session));
    localStorage.setItem(STORAGE.currentRole, session.role);
  };
  const clearSession = () => {
    localStorage.removeItem(STORAGE.currentUser);
    localStorage.removeItem(STORAGE.currentRole);
  };

  const createId = (prefix = 'ID') => `${prefix}_${Date.now()}_${Math.floor(Math.random() * 9000 + 1000)}`;
  const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  };

  const showToast = (message) => {
    const toast = qs('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => toast.classList.remove('show'), 3200);
  };

  const showMessage = (element, message) => {
    if (!element) return;
    element.textContent = message;
    element.classList.add('message-visible');
    window.clearTimeout(showMessage.timeout);
    showMessage.timeout = window.setTimeout(() => {
      element.textContent = '';
      element.classList.remove('message-visible');
    }, 4200);
  };

  const showElement = (element) => element?.classList.remove('hidden');
  const hideElement = (element) => element?.classList.add('hidden');
  const redirect = (url) => window.location.href = url;

  const getCurrentUser = () => {
    const session = getSession();
    if (!session) return null;
    if (session.role === 'Admin') return ADMIN_CREDENTIALS;
    const key = session.role === 'User' ? STORAGE.users : STORAGE.mechanics;
    return getStorage(key).find((item) => item.id === session.id) || null;
  };

  const validateEmailUnique = (email) => {
    const normalized = email.trim().toLowerCase();
    if (normalized === ADMIN_CREDENTIALS.email) return false;
    const users = getStorage(STORAGE.users);
    const mechanics = getStorage(STORAGE.mechanics);
    return !users.some((user) => user.email.toLowerCase() === normalized) && !mechanics.some((mech) => mech.email.toLowerCase() === normalized);
  };

  const loginUser = (email, password, role) => {
    const normalized = email.trim().toLowerCase();
    if (role === 'Admin') {
      if (normalized === ADMIN_CREDENTIALS.email && password === ADMIN_CREDENTIALS.password) {
        const session = { id: 'admin', role: 'Admin', name: ADMIN_CREDENTIALS.name, email: ADMIN_CREDENTIALS.email };
        setSession(session);
        return session;
      }
      return null;
    }
    const key = role === 'User' ? STORAGE.users : STORAGE.mechanics;
    const profile = getStorage(key).find((item) => item.email.toLowerCase() === normalized && item.password === password) || null;
    if (!profile) return null;
    setSession({ id: profile.id, role, name: profile.name, email: profile.email });
    return profile;
  };

  const registerUser = (data) => {
    const email = data.email.trim().toLowerCase();
    if (!validateEmailUnique(email)) return { error: 'This email is already registered.' };
    const user = {
      id: createId('USER'),
      name: data.name.trim(),
      phone: data.phone.trim(),
      email,
      password: data.password,
      bikeModel: data.bikeModel.trim(),
      vehicleNumber: data.vehicleNumber.trim(),
      location: data.location.trim(),
      createdAt: new Date().toISOString(),
      requestIds: [],
    };
    const users = getStorage(STORAGE.users);
    users.push(user);
    setStorage(STORAGE.users, users);
    setSession({ id: user.id, role: 'User', name: user.name, email: user.email });
    return { user };
  };

  const registerMechanic = (data) => {
    const email = data.email.trim().toLowerCase();
    if (!validateEmailUnique(email)) return { error: 'This email is already registered.' };
    const mechanic = {
      id: createId('MECH'),
      name: data.name.trim(),
      phone: data.phone.trim(),
      email,
      password: data.password,
      garageName: data.garageName.trim(),
      serviceArea: data.serviceArea.trim(),
      experience: data.experience,
      roadsideService: data.roadsideService,
      skills: data.skills || [],
      createdAt: new Date().toISOString(),
    };
    const mechanics = getStorage(STORAGE.mechanics);
    mechanics.push(mechanic);
    setStorage(STORAGE.mechanics, mechanics);
    setSession({ id: mechanic.id, role: 'Mechanic', name: mechanic.name, email: mechanic.email });
    return { mechanic };
  };

  const addRequestToUser = (userId, requestId) => {
    const users = getStorage(STORAGE.users).map((user) => {
      if (user.id !== userId) return user;
      const requestIds = Array.isArray(user.requestIds) ? [...user.requestIds, requestId] : [requestId];
      return { ...user, requestIds };
    });
    setStorage(STORAGE.users, users);
  };

  const saveRequest = (request) => {
    const requests = getStorage(STORAGE.requests);
    requests.push(request);
    setStorage(STORAGE.requests, requests);
  };

  const updateRequest = (requestId, changes) => {
    const requests = getStorage(STORAGE.requests).map((request) => (request.id === requestId ? { ...request, ...changes } : request));
    setStorage(STORAGE.requests, requests);
  };

  const updateUser = (userId, changes) => {
    const users = getStorage(STORAGE.users).map((user) => (user.id === userId ? { ...user, ...changes } : user));
    setStorage(STORAGE.users, users);
  };

  const initHeader = () => {
    const logoutButton = qs('#headerLogout');
    const authLinks = qsa('.auth-link');
    const session = getSession();
    if (logoutButton) {
      if (!session) {
        logoutButton.style.display = 'none';
      } else {
        logoutButton.style.display = 'inline-flex';
        logoutButton.addEventListener('click', (event) => {
          event.preventDefault();
          clearSession();
          showToast('Logged out successfully');
          setTimeout(() => redirect('auth.html'), 300);
        });
      }
    }
    authLinks.forEach((link) => {
      if (!session) return;
      if (session.role === 'User') link.href = 'user-dashboard.html';
      if (session.role === 'Mechanic') link.href = 'mechanic-dashboard.html';
      if (session.role === 'Admin') link.href = 'admin-dashboard.html';
    });
  };

  const bindAuthTabs = () => {
    qsa('.auth-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const panel = tab.dataset.panel;
        qsa('.auth-tab').forEach((item) => item.classList.toggle('active', item === tab));
        qsa('.auth-panel').forEach((section) => section.classList.toggle('active', section.id === `panel-${panel}`));
      });
    });
    const initial = window.location.hash.replace('#', '');
    if (initial) {
      const selected = qsa(`.auth-tab[data-panel="${initial}"]`)[0];
      if (selected) selected.click();
    }
  };

  const initAuthPage = () => {
    const session = getSession();
    if (session) {
      redirect(session.role === 'User' ? 'user-dashboard.html' : session.role === 'Mechanic' ? 'mechanic-dashboard.html' : 'admin-dashboard.html');
      return;
    }
    bindAuthTabs();
    const loginForm = qs('#loginForm');
    const signupUserForm = qs('#signupUserForm');
    const signupMechanicForm = qs('#signupMechanicForm');
    loginForm?.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target;
      const profile = loginUser(form.email.value, form.password.value, form.role.value);
      const messageEl = qs('#loginMessage');
      if (!profile) {
        showMessage(messageEl, 'Invalid credentials for the selected role.');
        return;
      }
      showToast('Signed in successfully');
      setTimeout(() => redirect(form.role.value === 'User' ? 'user-dashboard.html' : form.role.value === 'Mechanic' ? 'mechanic-dashboard.html' : 'admin-dashboard.html'), 300);
    });
    signupUserForm?.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target;
      const data = {
        name: form.name.value,
        phone: form.phone.value,
        email: form.email.value,
        password: form.password.value,
        bikeModel: form.bikeModel.value,
        vehicleNumber: form.vehicleNumber.value,
        location: form.location.value,
      };
      const messageEl = qs('#signupUserMessage');
      const result = registerUser(data);
      if (result.error) {
        showMessage(messageEl, result.error);
        return;
      }
      showToast('User account created. Redirecting...');
      setTimeout(() => redirect('user-dashboard.html'), 400);
    });
    signupMechanicForm?.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target;
      const data = {
        name: form.name.value,
        phone: form.phone.value,
        email: form.email.value,
        password: form.password.value,
        garageName: form.garageName.value,
        serviceArea: form.serviceArea.value,
        experience: form.experienceYears.value,
        roadsideService: form.roadsideService.value,
        skills: Array.from(form.querySelectorAll('input[name="skills"]:checked')).map((input) => input.value),
      };
      const messageEl = qs('#signupMechanicMessage');
      const result = registerMechanic(data);
      if (result.error) {
        showMessage(messageEl, result.error);
        return;
      }
      showToast('Mechanic account created. Redirecting...');
      setTimeout(() => redirect('mechanic-dashboard.html'), 400);
    });
  };

  const initRequestHelpPage = () => {
    const session = getSession();
    const message = qs('#requestAccessNotice');
    const form = qs('#breakdownForm');
    const user = getCurrentUser();
    if (!session || session.role !== 'User' || !user) {
      showElement(message);
      message.innerHTML = 'Please <a href="auth.html">login as a user</a> to submit a breakdown request.';
      hideElement(form);
      return;
    }
    hideElement(message);
    showElement(form);
    qs('#requestUserName').value = user.name;
    qs('#requestPhone').value = user.phone;
    qs('#requestBikeModel').value = user.bikeModel;
    qs('#requestVehicleNumber').value = user.vehicleNumber || '';
    qs('#requestArea').value = user.location || '';
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const request = {
        id: createId('REQ'),
        userId: user.id,
        userName: user.name,
        userPhone: user.phone,
        bikeModel: user.bikeModel,
        vehicleNumber: data.get('vehicleNumber')?.toString() || user.vehicleNumber || '',
        location: data.get('location')?.toString() || '',
        area: data.get('area')?.toString() || user.location || '',
        issueType: data.get('issueType')?.toString() || '',
        description: data.get('description')?.toString() || '',
        urgency: data.get('urgency')?.toString() || '',
        status: 'Pending',
        createdAt: new Date().toISOString(),
        mechanicId: '',
        mechanicName: '',
        mechanicPhone: '',
        partsUsed: '',
        labourCharge: '',
        serviceNotes: '',
        completedAt: '',
        feedbackRating: '',
      };
      saveRequest(request);
      addRequestToUser(user.id, request.id);
      showToast('Breakdown request submitted. YSE will connect you with a nearby service engineer.');
      form.reset();
      qs('#requestUserName').value = user.name;
      qs('#requestPhone').value = user.phone;
      qs('#requestBikeModel').value = user.bikeModel;
      qs('#requestVehicleNumber').value = user.vehicleNumber || '';
      qs('#requestArea').value = user.location || '';
    });
  };

  const renderRecords = (container, records) => {
    if (!records.length) {
      container.innerHTML = '<div class="empty-state"><p>No service records yet.</p></div>';
      return;
    }
    const rows = records.map((record) => `
        <tr>
          <td>${record.id}</td>
          <td>${formatDate(record.createdAt)}</td>
          <td>${record.area || '-'}</td>
          <td>${record.bikeModel}</td>
          <td>${record.issueType}</td>
          <td>${record.mechanicName || 'Unassigned'}</td>
          <td>${record.status}</td>
          <td>${record.partsUsed || '-'}</td>
          <td>${record.labourCharge || '-'}</td>
          <td>${record.feedbackRating || '-'}</td>
        </tr>
      `).join('');
    container.innerHTML = `
      <div class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Date / time</th>
              <th>Location</th>
              <th>Bike model</th>
              <th>Issue</th>
              <th>Assigned mechanic</th>
              <th>Status</th>
              <th>Parts used</th>
              <th>Labour</th>
              <th>Feedback</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  };

  const switchDashboardSection = (container, targetId) => {
    qsa('.dashboard-link', container).forEach((button) => {
      button.classList.toggle('active', button.dataset.target === targetId);
    });
    qsa('.dashboard-content > section', container).forEach((section) => {
      section.classList.toggle('hidden', section.id !== targetId);
    });
  };

  const initUserDashboardPage = () => {
    const session = getSession();
    if (!session || session.role !== 'User') { redirect('auth.html'); return; }
    const user = getCurrentUser();
    if (!user) { clearSession(); redirect('auth.html'); return; }
    qs('#welcomeMessage').textContent = `Welcome back, ${user.name}`;
    qs('#userFullName').textContent = user.name;
    qs('#userEmail').textContent = user.email;
    qs('#userLocation').textContent = user.location || 'Area not set';
    qs('#userBikeModel').textContent = user.bikeModel;
    const userRequests = getStorage(STORAGE.requests).filter((request) => request.userId === user.id);
    qs('#totalRequests').textContent = userRequests.length;
    qs('#pendingRequests').textContent = userRequests.filter((request) => request.status === 'Pending').length;
    qs('#activeRequests').textContent = userRequests.filter((request) => request.status === 'Assigned' || request.status === 'In Progress').length;
    qs('#completedRequests').textContent = userRequests.filter((request) => request.status === 'Completed').length;
    const recordsContainer = qs('#recordsContainer');
    renderRecords(recordsContainer, userRequests);
    const requestForm = qs('#userRequestForm');
    if (requestForm) {
      qs('#requestUserName').value = user.name;
      qs('#requestPhone').value = user.phone;
      qs('#requestBikeModel').value = user.bikeModel;
      qs('#requestVehicleNumber').value = user.vehicleNumber || '';
      qs('#requestArea').value = user.location || '';
      requestForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(requestForm);
        const request = {
          id: createId('REQ'),
          userId: user.id,
          userName: user.name,
          userPhone: user.phone,
          bikeModel: user.bikeModel,
          vehicleNumber: data.get('vehicleNumber')?.toString() || user.vehicleNumber || '',
          location: data.get('location')?.toString() || '',
          area: data.get('area')?.toString() || user.location || '',
          issueType: data.get('issueType')?.toString() || '',
          description: data.get('description')?.toString() || '',
          urgency: data.get('urgency')?.toString() || '',
          status: 'Pending',
          createdAt: new Date().toISOString(),
          mechanicId: '',
          mechanicName: '',
          mechanicPhone: '',
          partsUsed: '',
          labourCharge: '',
          serviceNotes: '',
          completedAt: '',
          feedbackRating: '',
        };
        saveRequest(request);
        addRequestToUser(user.id, request.id);
        showToast('Breakdown request submitted. YSE will connect you with a nearby service engineer.');
        renderRecords(recordsContainer, getStorage(STORAGE.requests).filter((req) => req.userId === user.id));
        requestForm.reset();
        qs('#requestUserName').value = user.name;
        qs('#requestPhone').value = user.phone;
        qs('#requestBikeModel').value = user.bikeModel;
        qs('#requestVehicleNumber').value = user.vehicleNumber || '';
        qs('#requestArea').value = user.location || '';
      });
    }
    const profileForm = qs('#userProfileForm');
    if (profileForm) {
      qs('#profileName').value = user.name;
      qs('#profilePhone').value = user.phone;
      qs('#profileBikeModel').value = user.bikeModel;
      qs('#profileVehicleNumber').value = user.vehicleNumber || '';
      qs('#profileLocation').value = user.location || '';
      profileForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(profileForm);
        const updates = {
          name: data.get('name')?.toString() || user.name,
          phone: data.get('phone')?.toString() || user.phone,
          bikeModel: data.get('bikeModel')?.toString() || user.bikeModel,
          vehicleNumber: data.get('vehicleNumber')?.toString() || user.vehicleNumber || '',
          location: data.get('location')?.toString() || user.location || '',
        };
        updateUser(user.id, updates);
        showToast('Profile updated successfully');
        qs('#welcomeMessage').textContent = `Welcome back, ${updates.name}`;
        qs('#userFullName').textContent = updates.name;
        qs('#userLocation').textContent = updates.location || 'Area not set';
        qs('#userBikeModel').textContent = updates.bikeModel;
      });
    }
    const dashboard = qs('.dashboard-shell');
    if (dashboard) {
      qsa('.dashboard-link', dashboard).forEach((button) => {
        button.addEventListener('click', () => switchDashboardSection(dashboard, button.dataset.target));
      });
    }
  };

  const initMechanicDashboardPage = () => {
    const session = getSession();
    if (!session || session.role !== 'Mechanic') { redirect('auth.html'); return; }
    const mechanic = getCurrentUser();
    if (!mechanic) { clearSession(); redirect('auth.html'); return; }
    qs('#mechanicName').textContent = mechanic.name;
    qs('#mechanicGarage').textContent = mechanic.garageName;
    qs('#mechanicArea').textContent = mechanic.serviceArea;
    qs('#mechanicExperience').textContent = `${mechanic.experience} years`;
    qs('#mechanicAvailability').textContent = mechanic.roadsideService;
    qs('#mechanicSkills').textContent = mechanic.skills.join(', ') || 'No skills listed';
    const openRequestsList = qs('#openRequestsList');
    const acceptedJobsList = qs('#acceptedJobsList');
    const serviceRequestSelect = qs('#serviceRequestId');
    const allRequests = getStorage(STORAGE.requests);
    const openRequests = allRequests.filter((request) => request.status === 'Pending');
    const acceptedJobs = allRequests.filter((request) => request.mechanicId === mechanic.id);
    openRequestsList.innerHTML = openRequests.length
      ? openRequests.map((request) => `
          <article class="request-card">
            <div>
              <strong>${request.issueType}</strong>
              <span>${formatDate(request.createdAt)}</span>
            </div>
            <p>${request.userName} • ${request.area || 'Location not set'}</p>
            <p>${request.bikeModel} • ${request.description}</p>
            <button class="button button-primary accept-request" data-request-id="${request.id}">Accept request</button>
          </article>
        `).join('')
      : '<div class="empty-state"><p>No open requests yet.</p></div>';
    acceptedJobsList.innerHTML = acceptedJobs.length
      ? acceptedJobs.map((request) => `
          <article class="request-card">
            <div>
              <strong>${request.issueType}</strong>
              <span>${request.status}</span>
            </div>
            <p>${request.userName} • ${request.area || 'No area'}</p>
            <p>${request.bikeModel} • ${request.description}</p>
            <p><strong>Assigned to:</strong> ${request.mechanicName}</p>
          </article>
        `).join('')
      : '<div class="empty-state"><p>No accepted jobs yet.</p></div>';
    qsa('.accept-request', openRequestsList).forEach((button) => {
      button.addEventListener('click', () => {
        const requestId = button.dataset.requestId;
        const request = getStorage(STORAGE.requests).find((item) => item.id === requestId);
        if (!request) return;
        updateRequest(requestId, {
          status: 'Assigned',
          mechanicId: mechanic.id,
          mechanicName: mechanic.name,
          mechanicPhone: mechanic.phone,
        });
        showToast('Request accepted. It is now assigned to you.');
        initMechanicDashboardPage();
      });
    });
    if (serviceRequestSelect) {
      serviceRequestSelect.innerHTML = acceptedJobs.length
        ? acceptedJobs.map((request) => `<option value="${request.id}">${request.id} • ${request.userName} • ${request.issueType}</option>`).join('')
        : '<option value="">No active jobs</option>';
    }
    const serviceForm = qs('#mechanicServiceForm');
    serviceForm?.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target;
      const data = new FormData(form);
      const requestId = data.get('requestId')?.toString() || '';
      const status = data.get('status')?.toString() || 'Assigned';
      const completedAt = data.get('completedAt')?.toString() || '';
      const changes = {
        status,
        partsUsed: data.get('partsUsed')?.toString() || '',
        labourCharge: data.get('labourCharge')?.toString() || '',
        serviceNotes: data.get('serviceNotes')?.toString() || '',
      };
      if (status === 'Completed') {
        changes.completedAt = completedAt || new Date().toISOString();
      }
      updateRequest(requestId, changes);
      showToast('Service update saved.');
      initMechanicDashboardPage();
    });
    const dashboard = qs('.dashboard-shell');
    if (dashboard) {
      qsa('.dashboard-link', dashboard).forEach((button) => {
        button.addEventListener('click', () => switchDashboardSection(dashboard, button.dataset.target));
      });
    }
  };

  const initAdminDashboardPage = () => {
    const session = getSession();
    if (!session || session.role !== 'Admin') { redirect('auth.html'); return; }
    const users = getStorage(STORAGE.users);
    const mechanics = getStorage(STORAGE.mechanics);
    const requests = getStorage(STORAGE.requests);
    qs('#adminTotalUsers').textContent = users.length;
    qs('#adminTotalMechanics').textContent = mechanics.length;
    qs('#adminTotalRequests').textContent = requests.length;
    qs('#adminPendingRequests').textContent = requests.filter((request) => request.status === 'Pending').length;
    qs('#adminCompletedRequests').textContent = requests.filter((request) => request.status === 'Completed').length;
    const usersTable = qs('#adminUsersTable');
    const mechanicsTable = qs('#adminMechanicsTable');
    const requestsTable = qs('#adminRequestsTable');
    const assignRequestSelect = qs('#assignRequestId');
    const assignMechanicSelect = qs('#assignMechanicId');
    usersTable.innerHTML = users.length
      ? `
        <div class="table-responsive">
          <table class="table">
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Bike</th><th>Area</th></tr></thead>
            <tbody>${users.map((user) => `
                <tr>
                  <td>${user.name}</td>
                  <td>${user.email}</td>
                  <td>${user.phone}</td>
                  <td>${user.bikeModel}</td>
                  <td>${user.location}</td>
                </tr>
              `).join('')}</tbody>
          </table>
        </div>
      `
      : '<div class="empty-state"><p>No users registered yet.</p></div>';
    mechanicsTable.innerHTML = mechanics.length
      ? `
        <div class="table-responsive">
          <table class="table">
            <thead><tr><th>Name</th><th>Email</th><th>Garage</th><th>Area</th><th>Skills</th></tr></thead>
            <tbody>${mechanics.map((mechanic) => `
                <tr>
                  <td>${mechanic.name}</td>
                  <td>${mechanic.email}</td>
                  <td>${mechanic.garageName}</td>
                  <td>${mechanic.serviceArea}</td>
                  <td>${mechanic.skills.join(', ')}</td>
                </tr>
              `).join('')}</tbody>
          </table>
        </div>
      `
      : '<div class="empty-state"><p>No mechanics registered yet.</p></div>';
    requestsTable.innerHTML = requests.length
      ? `
        <div class="table-responsive">
          <table class="table">
            <thead><tr><th>ID</th><th>User</th><th>Issue</th><th>Status</th><th>Mechanic</th><th>Created</th></tr></thead>
            <tbody>${requests.map((request) => `
                <tr>
                  <td>${request.id}</td>
                  <td>${request.userName}</td>
                  <td>${request.issueType}</td>
                  <td>${request.status}</td>
                  <td>${request.mechanicName || 'Unassigned'}</td>
                  <td>${formatDate(request.createdAt)}</td>
                </tr>
              `).join('')}</tbody>
          </table>
        </div>
      `
      : '<div class="empty-state"><p>No requests have been submitted yet.</p></div>';
    assignRequestSelect.innerHTML = requests.filter((request) => request.status === 'Pending').map((request) => `<option value="${request.id}">${request.id} • ${request.userName} • ${request.issueType}</option>`).join('') || '<option value="">No pending requests</option>';
    assignMechanicSelect.innerHTML = mechanics.map((mechanic) => `<option value="${mechanic.id}">${mechanic.name} • ${mechanic.serviceArea}</option>`).join('') || '<option value="">No mechanics available</option>';
    qs('#assignMechanicForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(event.target);
      const requestId = data.get('requestId')?.toString() || '';
      const mechanicId = data.get('mechanicId')?.toString() || '';
      const mechanic = getStorage(STORAGE.mechanics).find((item) => item.id === mechanicId);
      if (!requestId || !mechanic) {
        showToast('Please choose both a request and a mechanic.');
        return;
      }
      updateRequest(requestId, {
        status: 'Assigned',
        mechanicId: mechanic.id,
        mechanicName: mechanic.name,
        mechanicPhone: mechanic.phone,
      });
      showToast('Mechanic manually assigned to the request.');
      initAdminDashboardPage();
    });
    const dashboard = qs('.dashboard-shell');
    if (dashboard) {
      qsa('.dashboard-link', dashboard).forEach((button) => {
        button.addEventListener('click', () => switchDashboardSection(dashboard, button.dataset.target));
      });
    }
  };

  const revealAll = () => {
    qsa('.reveal').forEach((element) => element.classList.add('reveal-visible'));
  };

  const initApp = () => {
    initHeader();
    revealAll();
    const page = document.body.dataset.page;
    if (!page) return;
    if (page === 'auth') initAuthPage();
    if (page === 'request-help') initRequestHelpPage();
    if (page === 'user-dashboard') initUserDashboardPage();
    if (page === 'mechanic-dashboard') initMechanicDashboardPage();
    if (page === 'admin-dashboard') initAdminDashboardPage();
  };

  return { init: initApp };
})();

window.addEventListener('DOMContentLoaded', App.init);
