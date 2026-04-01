import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, doc, updateDoc, deleteDoc, onSnapshot, query, where, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// 🔥 Your Firebase config
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDdiQU1YYfGoSVUJ6LNHbKKckJoSCUkEy0",
  authDomain: "cloud-note-ba927.firebaseapp.com",
  projectId: "cloud-note-ba927",
  storageBucket: "cloud-note-ba927.firebasestorage.app",
  messagingSenderId: "405987814817",
  appId: "1:405987814817:web:f1c6102724c9f0f504efe0",
  measurementId: "G-ZGFL2SM2HZ"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

// DOM Elements
const homeSection = document.getElementById('homeSection');
const getStartedBtn = document.getElementById('getStartedBtn');
const authSection = document.getElementById('authSection');
const dashboardSection = document.getElementById('dashboardSection');
const emailInput = document.getElementById('emailInput');
const passwordInput = document.getElementById('passwordInput');
const authSubmitBtn = document.getElementById('authSubmitBtn');
const toggleAuthBtn = document.getElementById('toggleAuthBtn');
const authTitle = document.getElementById('authTitle');
const authSubtitle = document.getElementById('authSubtitle');
const toggleText = document.getElementById('toggleText');
const authError = document.getElementById('authError');
const userEmailDisplay = document.getElementById('userEmailDisplay');

// Editor
const noteTitle = document.getElementById('noteTitle');
const noteBody = document.getElementById('noteBody');
const noteCategory = document.getElementById('noteCategory');
const noteColor = document.getElementById('noteColor');
const pinToggleBtn = document.getElementById('pinToggleBtn');
const voiceBtn = document.getElementById('voiceBtn');
const reminderInput = document.getElementById('reminderInput');
const saveNoteBtn = document.getElementById('saveNoteBtn');
const syncStatus = document.getElementById('syncStatus');
const editingNoteId = document.getElementById('editingNoteId');
const notesGrid = document.getElementById('notesGrid');
const emptyState = document.getElementById('emptyState');

// Filters & Extras
const searchInput = document.getElementById('searchInput');
const filterCategory = document.getElementById('filterCategory');
const sortSelect = document.getElementById('sortSelect');
const themeToggle = document.getElementById('themeToggle');

// State
let currentUser = null;
let currentNotes = [];
let isPinned = false;

// ================= THEME (Dark/Light Mode) =================
const savedTheme = localStorage.getItem('theme') || 'light-mode';
document.body.className = savedTheme;
themeToggle.addEventListener('click', () => {
  const isDark = document.body.classList.toggle('dark-mode');
  if(!isDark) document.body.classList.add('light-mode');
  else document.body.classList.remove('light-mode');
  localStorage.setItem('theme', document.body.classList.contains('dark-mode') ? 'dark-mode' : 'light-mode');
});

// ================= AUTHENTICATION =================
let isAuthScreenStarted = false;
let authMode = 'login'; // 'login' or 'signup'

if (getStartedBtn) {
  getStartedBtn.addEventListener('click', () => {
    isAuthScreenStarted = true;
    authError.textContent = ""; // Clear any previous error messages
    homeSection.classList.add('hidden');
    authSection.classList.remove('hidden');
  });
}

function toggleAuthMode() {
  authMode = authMode === 'login' ? 'signup' : 'login';
  authError.textContent = "";
  
  if (authMode === 'signup') {
    authTitle.textContent = "Create Account";
    authSubtitle.textContent = "Sign up to start saving your cloud notes.";
    authSubmitBtn.textContent = "Sign Up";
    toggleText.innerHTML = `Already have an account? <a href="#" id="toggleAuthBtn">Login</a>`;
  } else {
    authTitle.textContent = "Login to Cloud Notes";
    authSubtitle.textContent = "Enter your credentials to access your notes.";
    authSubmitBtn.textContent = "Login";
    toggleText.innerHTML = `Don't have an account? <a href="#" id="toggleAuthBtn">Sign Up</a>`;
  }
  
  // Re-attach listener because innerHTML wipes it
  document.getElementById('toggleAuthBtn').addEventListener('click', (e) => {
    e.preventDefault();
    toggleAuthMode();
  });
}

if (toggleAuthBtn) {
  toggleAuthBtn.addEventListener('click', (e) => {
    e.preventDefault();
    toggleAuthMode();
  });
}

onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUser = user;
    if (homeSection) homeSection.classList.add('hidden');
    authSection.classList.add('hidden');
    dashboardSection.classList.remove('hidden');
    userEmailDisplay.textContent = user.email;
    loadNotes();
  } else {
    currentUser = null;
    dashboardSection.classList.add('hidden');
    
    if (!isAuthScreenStarted && homeSection) {
      homeSection.classList.remove('hidden');
      authSection.classList.add('hidden');
    } else {
      if (homeSection) homeSection.classList.add('hidden');
      authSection.classList.remove('hidden');
    }
    
    currentNotes = [];
    renderNotes([]);
  }
});

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if(!authForm.checkValidity()) return authForm.reportValidity();
  
  const email = emailInput.value;
  const password = passwordInput.value;
  
  try {
    authError.textContent = "";
    authSubmitBtn.disabled = true;
    authSubmitBtn.textContent = "Please wait...";
    
    if (authMode === 'login') {
      await signInWithEmailAndPassword(auth, email, password);
    } else {
      await createUserWithEmailAndPassword(auth, email, password);
    }
  } catch (error) {
    authError.textContent = error.message;
    authSubmitBtn.disabled = false;
    authSubmitBtn.textContent = authMode === 'login' ? "Login" : "Sign Up";
  }
});

logoutBtn.addEventListener('click', () => signOut(auth));

// ================= DRAFT AUTO-SAVE =================
function saveDraft() {
  if(editingNoteId.value) return; // Don't autosave while editing
  const draft = {
    title: noteTitle.value,
    body: noteBody.value,
    category: noteCategory.value,
    color: noteColor.value,
    isPinned
  };
  localStorage.setItem('noteDraft', JSON.stringify(draft));
  syncStatus.textContent = "Draft saved locally";
}

function loadDraft() {
  const draft = JSON.parse(localStorage.getItem('noteDraft'));
  if (draft && !editingNoteId.value) {
    noteTitle.value = draft.title || "";
    noteBody.value = draft.body || "";
    noteCategory.value = draft.category || "Personal";
    noteColor.value = draft.color || "#ffffff";
    isPinned = draft.isPinned || false;
    updatePinBtnUI();
  }
}
noteTitle.addEventListener('input', saveDraft);
noteBody.addEventListener('input', saveDraft);
loadDraft();

// ================= EDITOR HELPERS =================
pinToggleBtn.addEventListener('click', () => {
  isPinned = !isPinned;
  updatePinBtnUI();
});

function updatePinBtnUI() {
  pinToggleBtn.style.color = isPinned ? '#ff9800' : 'var(--text-muted)';
}

// Image feature removed

// Voice Input
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if(SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  
  recognition.onresult = (e) => {
    noteBody.value += " " + e.results[0][0].transcript;
    saveDraft();
  };
  
  voiceBtn.addEventListener('click', () => {
    recognition.start();
    showToast("Listening...");
  });
} else {
  voiceBtn.style.display = 'none';
}

// Simulated AI
document.getElementById('btnSummarize').addEventListener('click', () => {
  if(!noteBody.value) return showToast("Note is empty!");
  syncStatus.textContent = "AI is summarizing...";
  setTimeout(() => {
    noteBody.value = noteBody.value.split('.').slice(0, 2).join('.') + ". (Summarized)";
    syncStatus.textContent = "Ready";
  }, 1000);
});

document.getElementById('btnGenTitle').addEventListener('click', () => {
  if(!noteBody.value) return showToast("Note is empty!");
  syncStatus.textContent = "AI generating title...";
  setTimeout(() => {
    noteTitle.value = "AI: " + noteBody.value.split(' ').slice(0, 3).join(' ') + "...";
    syncStatus.textContent = "Ready";
  }, 1000);
});

document.getElementById('btnImprove').addEventListener('click', () => {
  if(!noteBody.value) return showToast("Note is empty!");
  syncStatus.textContent = "AI improving text...";
  setTimeout(() => {
    noteBody.value = noteBody.value.replace(/very /g, 'extremely ').replace(/good/g, 'excellent');
    syncStatus.textContent = "Ready";
  }, 1000);
});

// Toast notification
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

// ================= CRUD OPERATIONS =================

saveNoteBtn.addEventListener('click', async () => {
  const title = noteTitle.value.trim();
  const body = noteBody.value.trim();
  if(!title && !body) return showToast("Cannot save empty note!");
  
  syncStatus.textContent = "Saving...";
  saveNoteBtn.disabled = true;

  try {

    syncStatus.textContent = "Saving note data...";
    const noteData = {
      userId: currentUser.uid,
      title: title || "Untitled Note",
      text: body,
      category: noteCategory.value,
      color: noteColor.value,
      isPinned: isPinned,
      reminderTime: reminderInput.value || null,
      updatedAt: serverTimestamp()
    };

    if (editingNoteId.value) {
      // Edit
      const docRef = doc(db, "notes", editingNoteId.value);
      await updateDoc(docRef, noteData);
      showToast("Note updated");
    } else {
      // Create
      noteData.createdAt = serverTimestamp();
      await addDoc(collection(db, "notes"), noteData);
      showToast("Note added");
    }

    // Reset Form
    noteTitle.value = "";
    noteBody.value = "";
    noteColor.value = "#ffffff";
    noteCategory.value = "Personal";
    isPinned = false;
    updatePinBtnUI();
    editingNoteId.value = "";
    reminderInput.value = "";
    saveNoteBtn.innerHTML = `<span class="material-icons-outlined">save</span> Add Note`;
    document.querySelector('.editor-card').classList.remove('editing');
    localStorage.removeItem('noteDraft');
    syncStatus.textContent = "All changes saved";

  } catch (error) {
    showToast("Error saving note: " + error.message);
    syncStatus.textContent = "Error saving";
  }

  saveNoteBtn.disabled = false;
});

// Load Notes using onSnapshot
let unsub = null;
function loadNotes() {
  if(unsub) unsub();
  const q = query(
    collection(db, "notes"), 
    where("userId", "==", currentUser.uid)
  );

  unsub = onSnapshot(q, (snapshot) => {
    currentNotes = [];
    snapshot.forEach(doc => currentNotes.push({ id: doc.id, ...doc.data() }));
    filterAndRender();
    updateAnalytics();
  });
}

window.deleteNote = async (id) => {
  if(confirm("Delete this note?")) {
    await deleteDoc(doc(db, "notes", id));
    showToast("Note deleted");
  }
};

window.editNote = (id) => {
  const note = currentNotes.find(n => n.id === id);
  if(!note) return;
  noteTitle.value = note.title;
  noteBody.value = note.text;
  noteCategory.value = note.category;
  noteColor.value = note.color || "#ffffff";
  isPinned = note.isPinned || false;
  reminderInput.value = note.reminderTime || "";
  editingNoteId.value = id;
  updatePinBtnUI();
  
  if(note.imageUrl) {
    imagePreview.src = note.imageUrl;
    imagePreviewContainer.classList.remove('hidden');
  } else {
    removeImageBtn.click();
  }

  saveNoteBtn.innerHTML = `<span class="material-icons-outlined">edit</span> Update Note`;
  document.querySelector('.editor-card').classList.add('editing');
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// ================= RENDER & FILTER =================
function filterAndRender() {
  const searchVal = searchInput.value.toLowerCase();
  const catVal = filterCategory.value;
  const sortVal = sortSelect.value;

  let filtered = currentNotes.filter(n => {
    const matchesSearch = (n.title && n.title.toLowerCase().includes(searchVal)) || 
                          (n.text && n.text.toLowerCase().includes(searchVal));
    const matchesCat = catVal === "All" || n.category === catVal;
    return matchesSearch && matchesCat;
  });

  filtered.sort((a, b) => {
    if (sortVal === "pinned") {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    }
    const tA = a.createdAt?.toMillis() || 0;
    const tB = b.createdAt?.toMillis() || 0;
    return sortVal === "oldest" ? tA - tB : tB - tA;
  });

  renderNotes(filtered);
}

searchInput.addEventListener('input', filterAndRender);
filterCategory.addEventListener('change', filterAndRender);
sortSelect.addEventListener('change', filterAndRender);

function renderNotes(notes) {
  notesGrid.innerHTML = "";
  if(notes.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  notes.forEach(note => {
    const dateStr = note.createdAt ? note.createdAt.toDate().toLocaleString() : "Just now";
    
    // Convert hex color to rgba for card background blending
    const cardBg = note.color ? note.color : "var(--surface-main)";
    const textColorStyle = note.color && note.color !== '#ffffff' ? 'color: #111;' : ''; 
    // ^ basic contrast rule, if color is set, override darkmode text to dark for readability

    const card = document.createElement('div');
    card.className = "note-card";
    card.style.backgroundColor = cardBg;
    if(textColorStyle) card.style.color = "#111"; // simple handling

    // Click handler for expansion
    card.addEventListener('click', (e) => {
      // Don't expand if clicking buttons
      if (e.target.closest('button')) return;
      card.classList.toggle('expanded');
    });

    card.innerHTML = `
      <div class="note-header">
        <h3 style="${textColorStyle}">${note.title}</h3>
        <span class="material-icons-outlined pin-badge" style="${note.isPinned ? '' : 'display:none;'}">push_pin</span>
      </div>
      ${note.imageUrl ? `<img src="${note.imageUrl}" class="note-image" alt="Attachment">` : ''}
      <div class="note-body" style="${textColorStyle}">${note.text}</div>
      ${note.reminderTime ? `<div style="font-size:11px; margin-bottom:8px; opacity:0.8">⏰ ${new Date(note.reminderTime).toLocaleString()}</div>` : ''}
      <span class="note-tags">${note.category}</span>
      <div class="note-footer">
        <span>${dateStr}</span>
        <div class="note-actions">
          <button onclick="exportSingleNotePdf('${note.id}')" title="Export PDF"><span class="material-icons-outlined">picture_as_pdf</span></button>
          <button onclick="exportSingleNoteTxt('${note.id}')" title="Export TXT"><span class="material-icons-outlined">description</span></button>
          <button onclick="editNote('${note.id}')" title="Edit"><span class="material-icons-outlined">edit</span></button>
          <button onclick="deleteNote('${note.id}')" title="Delete"><span class="material-icons-outlined">delete</span></button>
        </div>
      </div>
    `;
    notesGrid.appendChild(card);
  });
}

// ================= ANALYTICS =================
function updateAnalytics() {
  document.getElementById('totalNotesCount').textContent = currentNotes.length;
  
  const today = new Date().setHours(0,0,0,0);
  const todayNotes = currentNotes.filter(n => n.createdAt && n.createdAt.toDate().getTime() > today);
  document.getElementById('todayNotesCount').textContent = todayNotes.length;

  const cats = { Personal:0, Work:0, Study:0 };
  currentNotes.forEach(n => {
    if(cats[n.category] !== undefined) cats[n.category]++;
  });
  
  const catStats = document.getElementById('categoryStats');
  catStats.innerHTML = Object.entries(cats).map(([k,v]) => `
    <div class="stat-box" style="padding-left: 10px; font-size:12px; opacity:0.8">
      <span>${k}</span>
      <strong>${v}</strong>
    </div>
  `).join('');
}

// ================= EXPORT =================
document.getElementById('exportTextBtn').addEventListener('click', () => {
  let content = "";
  currentNotes.forEach(n => {
    content += `Title: ${n.title}\nCategory: ${n.category}\nDate: ${n.createdAt ? n.createdAt.toDate().toLocaleString() : ''}\nBody: ${n.text}\n-----------------\n\n`;
  });
  const blob = new Blob([content], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = "notes_export.txt";
  a.click();
});

document.getElementById('exportNotesBtn').addEventListener('click', () => {
  const wrapper = document.createElement('div');
  wrapper.style.padding = '20px';
  wrapper.style.fontFamily = 'Arial, sans-serif';
  wrapper.innerHTML = currentNotes.map(n => {
    const dateStr = n.createdAt ? n.createdAt.toDate().toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'}) : '';
    return `<div style="border:1px solid #ddd; border-radius:8px; padding:18px; margin-bottom:22px; page-break-inside:avoid;">
      <p style="font-size:18px; font-weight:bold; margin:0 0 4px;"> ${n.title || 'Untitled'} </p>
      <p style="font-size:11px; color:#888; margin:0 0 10px;">
        <span style="background:#ede9fe; color:#4f46e5; border-radius:12px; padding:2px 8px; font-size:11px; font-weight:600;">${n.category}</span>
        &nbsp; ${dateStr} ${n.isPinned ? '&nbsp; Pinned' : ''}
      </p>
      <hr style="border:none; border-top:1px solid #eee; margin:8px 0;">
      <p style="font-size:13px; line-height:1.7; color:#333; white-space:pre-wrap; margin:0;">${n.text || ''}</p>
    </div>`;
  }).join('');
  html2pdf().set({
    margin: [0.6, 0.7],
    filename: 'cloud_notes_export.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
  }).from(wrapper).save();
});

window.exportSingleNoteTxt = (id) => {
  const note = currentNotes.find(n => n.id === id);
  if(!note) return;
  const content = `Title: ${note.title}\nCategory: ${note.category}\nDate: ${note.createdAt ? note.createdAt.toDate().toLocaleString() : ''}\n\nBody:\n${note.text}`;
  const blob = new Blob([content], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${note.title.replace(/\s+/g, '_')}_export.txt`;
  a.click();
};

window.exportSingleNotePdf = (id) => {
  const note = currentNotes.find(n => n.id === id);
  if(!note) return;
  const element = document.createElement('div');
  element.style.padding = "20px";
  element.innerHTML = `
    <div style="margin-bottom:20px;">
      <h2 style="margin-bottom:5px;">${note.title}</h2>
      <p style="color:#666; font-size:12px; margin-bottom:15px;">Category: ${note.category} | Date: ${note.createdAt ? note.createdAt.toDate().toLocaleString() : ''}</p>
      ${note.imageUrl ? `<img src="${note.imageUrl}" style="max-width:100%; max-height:400px; margin-bottom:20px; border-radius:8px;">` : ''}
      <p style="white-space: pre-wrap; font-size:14px; line-height:1.6;">${note.text}</p>
    </div>
  `;
  const opt = {
    margin: 1,
    filename: `${note.title.replace(/\s+/g, '_')}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
  };
  html2pdf().set(opt).from(element).save();
};

// ================= REMINDERS =================
setInterval(() => {
  const now = new Date();
  currentNotes.forEach(note => {
    if(note.reminderTime) {
      const remTime = new Date(note.reminderTime);
      // If reminder time has just passed in the last minute
      if(remTime <= now && remTime > new Date(now.getTime() - 60000)) {
        alert(`⏰ Reminder for Note: "${note.title}"`);
        // We could also clear the reminder here if we wanted
      }
    }
  });
}, 60000); // check every minute