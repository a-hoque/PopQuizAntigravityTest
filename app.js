// PopQuiz Live Core Application Logic

// Global Application State
const state = {
  role: null, // 'teacher' or 'student'
  studentName: localStorage.getItem('popquiz_student_name') || '',
  activeQuiz: null, // Current live quiz object
  submissions: [], // Submissions list for active quiz
  currentQuizSession: null, // The quiz the student is currently sitting for
  studentAnswers: {}, // Map of questionId -> studentAnswer
  currentQuestionIndex: 0,
  examTimerInterval: null,
  examSecondsRemaining: 0,
  examTotalSeconds: 0,
  examStartTime: null,
  builderQuestions: [] // Questions currently in the creator form
};

// Initialize Broadcast Channel for real-time communication across tabs
let channel;
try {
  if (window.BroadcastChannel) {
    channel = new BroadcastChannel('popquiz_live_channel');
    channel.onmessage = (event) => {
      const data = event.data;
      if (data.type === 'QUIZ_PUBLISHED') {
        syncStateFromStorage();
      } else if (data.type === 'QUIZ_CLOSED') {
        syncStateFromStorage();
      } else if (data.type === 'SUBMISSION_SUBMITTED') {
        syncStateFromStorage();
      }
    };
  }
} catch (e) {
  console.warn("BroadcastChannel is not supported in this environment.", e);
}

// Global listen for localStorage changes (syncs other tabs)
window.addEventListener('storage', (e) => {
  if (e.key === 'popquiz_active_quiz' || e.key === 'popquiz_submissions') {
    syncStateFromStorage();
  }
});

// Broadcast changes helper
function notifySync(type) {
  if (channel) {
    channel.postMessage({ type });
  }
}

// Sync local state from localStorage and update UI
function syncStateFromStorage() {
  const storedQuiz = localStorage.getItem('popquiz_active_quiz');
  state.activeQuiz = storedQuiz ? JSON.parse(storedQuiz) : null;

  const storedSubmissions = localStorage.getItem('popquiz_submissions');
  state.submissions = storedSubmissions ? JSON.parse(storedSubmissions) : [];

  updateUIForState();
}

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  initDOMEvents();
  syncStateFromStorage();
  loadMBALibrary();
  
  // Set default view
  showView('view-role-selection');
});

// Switch Views helper
function showView(viewId) {
  document.querySelectorAll('.view-panel').forEach(panel => {
    panel.classList.remove('active');
  });
  
  const targetView = document.getElementById(viewId);
  if (targetView) {
    targetView.classList.add('active');
  }

  // Adjust header buttons
  const btnChangeRole = document.getElementById('btn-change-role');
  const roleIndicator = document.getElementById('role-indicator');
  
  if (viewId === 'view-role-selection') {
    btnChangeRole.style.display = 'none';
    roleIndicator.style.display = 'none';
  } else {
    btnChangeRole.style.display = 'inline-flex';
    roleIndicator.style.display = 'flex';
    
    // Update indicator info
    const roleAvatar = document.getElementById('role-avatar');
    const roleName = document.getElementById('role-name');
    
    if (state.role === 'teacher') {
      roleAvatar.innerText = 'T';
      roleAvatar.style.background = 'linear-gradient(135deg, var(--primary) 0%, #a2bcff 100%)';
      roleName.innerText = 'Teacher Mode';
    } else {
      roleAvatar.innerText = state.studentName ? state.studentName[0].toUpperCase() : 'S';
      roleAvatar.style.background = 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)';
      roleName.innerText = state.studentName || 'Student';
    }
  }
}

// Bind DOM event listeners
function initDOMEvents() {
  // Role Selector
  document.getElementById('card-select-teacher').addEventListener('click', () => {
    state.role = 'teacher';
    syncStateFromStorage();
    showView('view-teacher-dashboard');
    updateUIForState();
  });

  document.getElementById('card-select-student').addEventListener('click', () => {
    state.role = 'student';
    syncStateFromStorage();
    if (state.studentName) {
      showView('view-student-dashboard');
      showStudentSubView('student-lobby-view');
    } else {
      showView('view-student-dashboard');
      showStudentSubView('student-register-view');
    }
    updateUIForState();
  });

  // Switch Role / Home button
  document.getElementById('btn-change-role').addEventListener('click', () => {
    resetStudentExamState();
    state.role = null;
    showView('view-role-selection');
  });
  
  document.getElementById('btn-logo-home').addEventListener('click', () => {
    resetStudentExamState();
    state.role = null;
    showView('view-role-selection');
  });

  // Student Registry Submit
  const studentNameInput = document.getElementById('student-name-input');
  const btnStudentLogin = document.getElementById('btn-student-login');
  
  studentNameInput.addEventListener('input', () => {
    const val = studentNameInput.value.trim();
    btnStudentLogin.disabled = val.length < 2;
  });

  btnStudentLogin.addEventListener('click', () => {
    const name = studentNameInput.value.trim();
    if (name.length >= 2) {
      state.studentName = name;
      localStorage.setItem('popquiz_student_name', name);
      showStudentSubView('student-lobby-view');
      updateUIForState();
    }
  });

  // Creator Buttons
  document.getElementById('btn-add-mcq').addEventListener('click', () => {
    addQuestionToBuilder('multiple-choice');
  });
  document.getElementById('btn-add-sa').addEventListener('click', () => {
    addQuestionToBuilder('short-answer');
  });

  // Publish Quiz Button
  document.getElementById('btn-publish-quiz').addEventListener('click', publishCustomQuiz);

  // Close Live Session Button
  document.getElementById('btn-close-submissions').addEventListener('click', closeActiveQuiz);

  // Exam Sitting Navigation
  document.getElementById('btn-exam-prev').addEventListener('click', () => {
    if (state.currentQuestionIndex > 0) {
      state.currentQuestionIndex--;
      renderCurrentQuestion();
    }
  });

  document.getElementById('btn-exam-next').addEventListener('click', () => {
    if (state.currentQuestionIndex < state.currentQuizSession.questions.length - 1) {
      state.currentQuestionIndex++;
      renderCurrentQuestion();
    }
  });

  document.getElementById('btn-exam-submit').addEventListener('click', () => {
    submitStudentExam();
  });

  // Join Exam Modal Cancel/Start
  document.getElementById('btn-join-cancel').addEventListener('click', () => {
    document.getElementById('confirm-join-modal').classList.remove('active');
  });

  document.getElementById('btn-join-start').addEventListener('click', () => {
    document.getElementById('confirm-join-modal').classList.remove('active');
    startStudentExam();
  });

  // Report Back to Lobby Button
  document.getElementById('btn-report-back').addEventListener('click', () => {
    showStudentSubView('student-lobby-view');
    resetStudentExamState();
  });
}

// Student Subview switcher
function showStudentSubView(subViewId) {
  document.getElementById('student-register-view').style.display = 'none';
  document.getElementById('student-lobby-view').style.display = 'none';
  document.getElementById('student-exam-view').style.display = 'none';
  document.getElementById('student-report-view').style.display = 'none';
  
  document.getElementById(subViewId).style.display = 'block';
}

// Updates structural UI dependent on overall application state
function updateUIForState() {
  if (state.role === 'teacher') {
    // Show/Hide Live monitoring or Inactive room
    const liveDetails = document.getElementById('live-quiz-details');
    const liveInactive = document.getElementById('live-quiz-inactive');
    
    if (state.activeQuiz) {
      liveDetails.style.display = 'block';
      liveInactive.style.display = 'none';
      
      // Update monitoring headers
      document.getElementById('live-quiz-title').innerText = state.activeQuiz.title;
      document.getElementById('live-quiz-subject').innerText = `Subject: ${state.activeQuiz.subject}`;
      document.getElementById('live-quiz-code').innerText = state.activeQuiz.code;
      
      // Render submission stats and table
      renderLiveMonitoringData();
    } else {
      liveDetails.style.display = 'none';
      liveInactive.style.display = 'block';
    }
  } else if (state.role === 'student' && state.studentName) {
    // Student screen updates
    document.getElementById('student-name-display').innerText = state.studentName;
    document.getElementById('student-avatar-display').innerText = state.studentName[0].toUpperCase();
    
    const activeQuizzesContainer = document.getElementById('student-active-quizzes');
    const lobbyEmptyState = document.getElementById('student-lobby-empty');
    
    if (state.activeQuiz) {
      lobbyEmptyState.style.display = 'none';
      activeQuizzesContainer.style.display = 'grid';
      
      // Check if student already submitted this quiz to avoid taking it twice
      const hasSubmitted = state.submissions.some(sub => sub.studentName.toLowerCase() === state.studentName.toLowerCase());
      
      activeQuizzesContainer.innerHTML = `
        <div class="quiz-join-card">
          <div>
            <span class="library-badge mb-4" style="display: inline-block;">${state.activeQuiz.subject}</span>
            <h3>${state.activeQuiz.title}</h3>
            <p style="color: var(--text-body); font-size: 0.9rem; margin-top: 0.5rem;">${state.activeQuiz.description || 'No description provided.'}</p>
            <div class="quiz-join-meta">
              <div class="meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                <span>${state.activeQuiz.duration} min</span>
              </div>
              <div class="meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
                <span>${state.activeQuiz.questions.length} Questions</span>
              </div>
            </div>
          </div>
          <div>
            ${hasSubmitted ? 
              `<button class="btn btn-outline" style="width: 100%;" disabled>Already Submitted</button>` : 
              `<button class="btn btn-secondary" style="width: 100%;" onclick="triggerConfirmJoin()">Join & Start Exam</button>`
            }
          </div>
        </div>
      `;
    } else {
      activeQuizzesContainer.style.display = 'none';
      activeQuizzesContainer.innerHTML = '';
      lobbyEmptyState.style.display = 'flex';
      
      // If student is currently taking a quiz that gets closed/deleted by teacher, throw them out
      if (document.getElementById('student-exam-view').style.display === 'block') {
        alert("The live quiz session has been closed by the instructor.");
        resetStudentExamState();
        showStudentSubView('student-lobby-view');
      }
    }
  }
}

// Load MBA Quizzes from sample-data.js into library list
function loadMBALibrary() {
  const libraryList = document.getElementById('mba-library-list');
  libraryList.innerHTML = '';

  MBA_SAMPLE_QUIZZES.forEach(quiz => {
    const card = document.createElement('div');
    card.className = 'library-card';
    card.innerHTML = `
      <h4>
        <span>${quiz.title}</span>
        <span class="library-badge">${quiz.duration} min</span>
      </h4>
      <p>${quiz.description}</p>
      <div class="flex-between">
        <div class="library-meta">
          <span>Subject: <strong>${quiz.subject}</strong></span>
          <span>Questions: <strong>${quiz.questions.length}</strong></span>
        </div>
        <button class="btn btn-outline btn-sm" onclick="loadQuizIntoEditor('${quiz.id}')">Load into Editor</button>
      </div>
    `;
    libraryList.appendChild(card);
  });
}

// Loads a sample quiz into the Creator inputs for modification / publishing
window.loadQuizIntoEditor = function(quizId) {
  const quiz = MBA_SAMPLE_QUIZZES.find(q => q.id === quizId);
  if (!quiz) return;

  document.getElementById('quiz-title').value = quiz.title;
  document.getElementById('quiz-subject').value = quiz.subject;
  document.getElementById('quiz-duration').value = quiz.duration;
  document.getElementById('quiz-description').value = quiz.description;

  // Clear builder questions
  state.builderQuestions = [];
  const container = document.getElementById('creator-questions-container');
  container.innerHTML = '';

  // Inject each question
  quiz.questions.forEach(q => {
    addQuestionToBuilder(q.type, q);
  });

  updateCreatorQuestionCount();
  
  // Smooth scroll to creator section
  document.getElementById('quiz-title').scrollIntoView({ behavior: 'smooth' });
};

// Add a Question input card to the custom builder
function addQuestionToBuilder(type, data = null) {
  const container = document.getElementById('creator-questions-container');
  const questionId = 'builder-q-' + Date.now() + Math.random().toString(36).substr(2, 5);
  
  const questionCard = document.createElement('div');
  questionCard.className = 'question-form-card';
  questionCard.id = questionId;
  questionCard.dataset.type = type;

  let optionsHTML = '';
  let correctInputHTML = '';

  if (type === 'multiple-choice') {
    const defaultOptions = data ? data.options : ['', '', '', ''];
    const correctVal = data ? data.correctAnswer : '';
    
    optionsHTML = `
      <div class="form-group mt-4">
        <span class="form-label">Options (Check the correct answer)</span>
        <div class="options-builder">
          ${defaultOptions.map((opt, i) => {
            const isCorrect = data && opt === correctVal;
            return `
              <div class="option-input-wrapper">
                <input type="radio" name="correct-radio-${questionId}" class="correct-radio-indicator" value="${i}" ${isCorrect ? 'checked' : (i === 0 && !data ? 'checked' : '')}>
                <input type="text" class="form-control mcq-option-text" placeholder="Option ${String.fromCharCode(65 + i)}" value="${opt}">
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else {
    const correctVal = data ? data.correctAnswer : '';
    correctInputHTML = `
      <div class="form-group mt-4">
        <label class="form-label">Correct Answer</label>
        <input type="text" class="form-control sa-correct-answer" placeholder="e.g. Core Competency" value="${correctVal}">
      </div>
    `;
  }

  const defaultQuestionText = data ? data.questionText : '';
  const defaultExplanationText = data ? (data.explanation || '') : '';

  questionCard.innerHTML = `
    <button class="remove-question-btn" onclick="removeQuestionFromBuilder('${questionId}')">&times;</button>
    <div class="form-group">
      <label class="form-label">${type === 'multiple-choice' ? 'Multiple Choice Question' : 'Short Answer Question'}</label>
      <input type="text" class="form-control question-text-input" placeholder="Enter question description..." value="${defaultQuestionText}">
    </div>
    
    ${optionsHTML}
    ${correctInputHTML}

    <div class="form-group mt-4">
      <label class="form-label">Answer Explanation (Optional)</label>
      <input type="text" class="form-control question-explanation-input" placeholder="Explain the rationale behind the correct answer..." value="${defaultExplanationText}">
    </div>
  `;

  container.appendChild(questionCard);
  
  // Track this question form ID
  state.builderQuestions.push({ id: questionId, type });
  updateCreatorQuestionCount();
  
  // Add input listeners to trigger validatePublishButton
  questionCard.querySelectorAll('input').forEach(input => {
    input.addEventListener('input', validatePublishButton);
  });
  
  validatePublishButton();
}

// Remove question input card from custom builder
window.removeQuestionFromBuilder = function(id) {
  const el = document.getElementById(id);
  if (el) {
    el.remove();
  }
  state.builderQuestions = state.builderQuestions.filter(q => q.id !== id);
  updateCreatorQuestionCount();
  validatePublishButton();
};

function updateCreatorQuestionCount() {
  document.getElementById('creator-questions-count').innerText = state.builderQuestions.length;
}

// Validates whether the creator form is fully completed
function validatePublishButton() {
  const title = document.getElementById('quiz-title').value.trim();
  const subject = document.getElementById('quiz-subject').value.trim();
  const publishBtn = document.getElementById('btn-publish-quiz');

  let isValid = title.length > 0 && subject.length > 0 && state.builderQuestions.length > 0;

  if (isValid) {
    // Check questions inside builder
    for (const q of state.builderQuestions) {
      const qCard = document.getElementById(q.id);
      if (!qCard) continue;

      const qText = qCard.querySelector('.question-text-input').value.trim();
      if (qText.length === 0) {
        isValid = false;
        break;
      }

      if (q.type === 'multiple-choice') {
        const optionEls = qCard.querySelectorAll('.mcq-option-text');
        let optionsFilled = true;
        optionEls.forEach(optEl => {
          if (optEl.value.trim().length === 0) optionsFilled = false;
        });
        if (!optionsFilled) {
          isValid = false;
          break;
        }
      } else {
        const saCorrect = qCard.querySelector('.sa-correct-answer').value.trim();
        if (saCorrect.length === 0) {
          isValid = false;
          break;
        }
      }
    }
  }

  publishBtn.disabled = !isValid;
}

// Set inputs listeners for base details
document.getElementById('quiz-title').addEventListener('input', validatePublishButton);
document.getElementById('quiz-subject').addEventListener('input', validatePublishButton);

// Publish Custom Quiz live to localStorage
function publishCustomQuiz() {
  const title = document.getElementById('quiz-title').value.trim();
  const subject = document.getElementById('quiz-subject').value.trim();
  const duration = parseInt(document.getElementById('quiz-duration').value) || 5;
  const description = document.getElementById('quiz-description').value.trim();

  // Parse questions
  const parsedQuestions = state.builderQuestions.map((q, idx) => {
    const qCard = document.getElementById(q.id);
    const questionText = qCard.querySelector('.question-text-input').value.trim();
    const explanation = qCard.querySelector('.question-explanation-input').value.trim();

    let qObj = {
      id: `q-${idx}-${Date.now()}`,
      type: q.type,
      questionText,
      explanation
    };

    if (q.type === 'multiple-choice') {
      const optionInputs = qCard.querySelectorAll('.mcq-option-text');
      const options = Array.from(optionInputs).map(opt => opt.value.trim());
      
      const checkedRadio = qCard.querySelector(`input[name="correct-radio-${q.id}"]:checked`);
      const correctIdx = checkedRadio ? parseInt(checkedRadio.value) : 0;
      
      qObj.options = options;
      qObj.correctAnswer = options[correctIdx];
    } else {
      qObj.correctAnswer = qCard.querySelector('.sa-correct-answer').value.trim();
    }

    return qObj;
  });

  // Generate unique Quiz Code
  const code = (subject.replace(/\s+/g, '').substring(0, 3).toUpperCase() + '-' + Math.floor(100 + Math.random() * 900));

  const quizObject = {
    id: `quiz-${Date.now()}`,
    title,
    subject,
    duration,
    description,
    code,
    questions: parsedQuestions
  };

  // Write to Storage
  localStorage.setItem('popquiz_active_quiz', JSON.stringify(quizObject));
  localStorage.setItem('popquiz_submissions', JSON.stringify([]));

  // Sync state and notify other tabs
  syncStateFromStorage();
  notifySync('QUIZ_PUBLISHED');
}

// Close current active quiz and clear dashboard
function closeActiveQuiz() {
  if (confirm("Are you sure you want to close this live quiz session? Students will no longer be able to submit answers.")) {
    localStorage.removeItem('popquiz_active_quiz');
    localStorage.removeItem('popquiz_submissions');
    
    syncStateFromStorage();
    notifySync('QUIZ_CLOSED');
  }
}

// Calculations & Redraw for Teacher's Live Submissions Room
function renderLiveMonitoringData() {
  const submissionsList = document.getElementById('submissions-list-body');
  const tableEmptyState = document.getElementById('table-empty-state');
  
  submissionsList.innerHTML = '';
  
  if (state.submissions.length === 0) {
    tableEmptyState.style.display = 'flex';
    document.getElementById('stat-submissions').innerText = '0';
    document.getElementById('stat-avg-score').innerText = '0%';
    document.getElementById('stat-pass-rate').innerText = '0%';
    return;
  }
  
  tableEmptyState.style.display = 'none';
  
  let totalPct = 0;
  let passCount = 0;
  
  state.submissions.forEach(sub => {
    const scorePct = Math.round((sub.scoreFraction.correct / sub.scoreFraction.total) * 100);
    totalPct += scorePct;
    
    const isPass = scorePct >= 60;
    if (isPass) passCount++;
    
    const statusText = isPass ? 'PASSED' : 'FAILED';
    const statusClass = isPass ? 'status-passed' : 'status-failed';
    
    const row = document.createElement('tr');
    row.innerHTML = `
      <td style="font-weight: 600;">${sub.studentName}</td>
      <td>
        <span style="font-family: 'Outfit', sans-serif; font-weight: 600; color: ${isPass ? 'var(--success)' : 'var(--accent)'};">${scorePct}%</span>
        <span style="font-size: 0.8rem; color: var(--text-muted);"> (${sub.scoreFraction.correct}/${sub.scoreFraction.total})</span>
      </td>
      <td><span class="status-badge ${statusClass}">${statusText}</span></td>
      <td style="font-family: 'Outfit', monospace; color: var(--text-muted);">${sub.durationStr}</td>
    `;
    submissionsList.appendChild(row);
  });
  
  const avgScore = Math.round(totalPct / state.submissions.length);
  const passRate = Math.round((passCount / state.submissions.length) * 100);
  
  document.getElementById('stat-submissions').innerText = state.submissions.length;
  document.getElementById('stat-avg-score').innerText = `${avgScore}%`;
  document.getElementById('stat-pass-rate').innerText = `${passRate}%`;
}

// Triggers confirmation modal prior to starting Student Exam
window.triggerConfirmJoin = function() {
  if (!state.activeQuiz) return;
  
  document.getElementById('confirm-modal-desc').innerText = `You are starting the exam "${state.activeQuiz.title}". Once you begin, the timer will countdown immediately.`;
  document.getElementById('confirm-modal-time').innerText = `${state.activeQuiz.duration} Minutes`;
  
  document.getElementById('confirm-join-modal').classList.add('active');
};

// Initialize Exam Room
function startStudentExam() {
  if (!state.activeQuiz) return;
  
  state.currentQuizSession = JSON.parse(JSON.stringify(state.activeQuiz));
  state.studentAnswers = {};
  state.currentQuestionIndex = 0;
  state.examTotalSeconds = state.currentQuizSession.duration * 60;
  state.examSecondsRemaining = state.examTotalSeconds;
  state.examStartTime = new Date();
  
  // Set UI elements
  document.getElementById('exam-quiz-title').innerText = state.currentQuizSession.title;
  document.getElementById('exam-quiz-subject').innerText = `Subject: ${state.currentQuizSession.subject}`;
  
  renderCurrentQuestion();
  showStudentSubView('student-exam-view');
  
  // Start countdown timer
  clearInterval(state.examTimerInterval);
  updateTimerDisplay();
  
  state.examTimerInterval = setInterval(() => {
    state.examSecondsRemaining--;
    updateTimerDisplay();
    
    if (state.examSecondsRemaining <= 0) {
      clearInterval(state.examTimerInterval);
      alert("Time is up! Submitting your answers automatically.");
      submitStudentExam();
    }
  }, 1000);
}

// Timer Display formatter
function updateTimerDisplay() {
  const timerBox = document.getElementById('exam-timer');
  const timerText = document.getElementById('exam-timer-text');
  
  const minutes = Math.floor(state.examSecondsRemaining / 60);
  const seconds = state.examSecondsRemaining % 60;
  
  const mStr = String(minutes).padStart(2, '0');
  const sStr = String(seconds).padStart(2, '0');
  timerText.innerText = `${mStr}:${sStr}`;
  
  // Warning at under 60 seconds
  if (state.examSecondsRemaining < 60) {
    timerBox.classList.add('timer-warning');
  } else {
    timerBox.classList.remove('timer-warning');
  }
}

// Renders the question index student is currently on
function renderCurrentQuestion() {
  const idx = state.currentQuestionIndex;
  const total = state.currentQuizSession.questions.length;
  const question = state.currentQuizSession.questions[idx];
  
  // Update progress bar
  const progressPct = ((idx) / total) * 100;
  document.getElementById('exam-progress-fill').style.width = `${progressPct}%`;
  
  document.getElementById('exam-question-number').innerText = `Question ${idx + 1} of ${total}`;
  document.getElementById('exam-question-text').innerText = question.questionText;
  
  // MCQ Options
  const mcqContainer = document.getElementById('exam-options-container');
  const saContainer = document.getElementById('exam-shortanswer-container');
  
  if (question.type === 'multiple-choice') {
    mcqContainer.style.display = 'grid';
    saContainer.style.display = 'none';
    
    mcqContainer.innerHTML = '';
    question.options.forEach((option, i) => {
      const char = String.fromCharCode(65 + i);
      const isSelected = state.studentAnswers[question.id] === option;
      
      const optBtn = document.createElement('button');
      optBtn.className = `option-btn ${isSelected ? 'selected' : ''}`;
      optBtn.innerHTML = `
        <span class="option-badge">${char}</span>
        <span>${option}</span>
      `;
      optBtn.addEventListener('click', () => {
        // Select option
        state.studentAnswers[question.id] = option;
        // Re-render options to update styles
        renderCurrentQuestion();
      });
      mcqContainer.appendChild(optBtn);
    });
  } else {
    // Short Answer
    mcqContainer.style.display = 'none';
    saContainer.style.display = 'block';
    
    const saInput = document.getElementById('student-short-answer');
    saInput.value = state.studentAnswers[question.id] || '';
    
    // Save on input change
    // Using simple input listener
    saInput.oninput = (e) => {
      state.studentAnswers[question.id] = e.target.value;
    };
  }
  
  // Navigation control states
  const btnPrev = document.getElementById('btn-exam-prev');
  const btnNext = document.getElementById('btn-exam-next');
  const btnSubmit = document.getElementById('btn-exam-submit');
  
  btnPrev.disabled = idx === 0;
  
  if (idx === total - 1) {
    btnNext.style.display = 'none';
    btnSubmit.style.display = 'inline-flex';
  } else {
    btnNext.style.display = 'inline-flex';
    btnSubmit.style.display = 'none';
  }
}

// Reset exam timer variables
function resetStudentExamState() {
  clearInterval(state.examTimerInterval);
  state.currentQuizSession = null;
  state.studentAnswers = {};
  state.currentQuestionIndex = 0;
  state.examSecondsRemaining = 0;
}

// Submit answers, calculate score and write to submissions
function submitStudentExam() {
  clearInterval(state.examTimerInterval);
  
  const end = new Date();
  const timeTakenSec = Math.round((end - state.examStartTime) / 1000);
  const minutes = Math.floor(timeTakenSec / 60);
  const seconds = timeTakenSec % 60;
  const durationStr = `${minutes}m ${seconds}s`;
  
  // Score calculations
  let correctCount = 0;
  const totalCount = state.currentQuizSession.questions.length;
  
  const gradingDetails = state.currentQuizSession.questions.map(q => {
    const studentAns = (state.studentAnswers[q.id] || '').trim();
    const correctAns = q.correctAnswer.trim();
    
    let isCorrect = false;
    
    if (q.type === 'multiple-choice') {
      isCorrect = studentAns === correctAns;
    } else {
      // Case insensitive short answer match
      isCorrect = studentAns.toLowerCase() === correctAns.toLowerCase();
    }
    
    if (isCorrect) correctCount++;
    
    return {
      questionId: q.id,
      questionText: q.questionText,
      studentAnswer: studentAns || '[No Answer]',
      correctAnswer: correctAns,
      isCorrect,
      explanation: q.explanation || ''
    };
  });
  
  const scoreFraction = { correct: correctCount, total: totalCount };
  const scorePct = Math.round((correctCount / totalCount) * 100);
  
  // Create submission record
  const submissionRecord = {
    id: `sub-${Date.now()}-${state.studentName}`,
    studentName: state.studentName,
    quizId: state.currentQuizSession.id,
    scoreFraction,
    durationStr,
    timeSeconds: timeTakenSec
  };
  
  // Write to central submissions list in storage
  const allSubmissions = JSON.parse(localStorage.getItem('popquiz_submissions') || '[]');
  allSubmissions.push(submissionRecord);
  localStorage.setItem('popquiz_submissions', JSON.stringify(allSubmissions));
  
  // Sync locally and trigger cross-tab broadcast
  syncStateFromStorage();
  notifySync('SUBMISSION_SUBMITTED');
  
  // Show report subview
  renderExamReportCard(scorePct, scoreFraction, durationStr, gradingDetails);
  showStudentSubView('student-report-view');
}

// Renders the student results report card with animated radial progress and review breakdown
function renderExamReportCard(scorePct, scoreFraction, durationStr, gradingDetails) {
  // Score text
  document.getElementById('report-score-percent').innerText = `${scorePct}%`;
  document.getElementById('report-score-fraction').innerText = `${scoreFraction.correct} / ${scoreFraction.total} Correct`;
  
  // Status badges
  const statusVal = document.getElementById('report-stat-status');
  const isPass = scorePct >= 60;
  statusVal.innerText = isPass ? 'PASSED' : 'FAILED';
  statusVal.style.color = isPass ? 'var(--success)' : 'var(--accent)';
  
  document.getElementById('report-stat-time').innerText = durationStr;
  
  // Feedback Messages
  const reportMsg = document.getElementById('report-message');
  if (scorePct === 100) {
    reportMsg.innerText = "Exceptional performance! A perfect scorecard.";
  } else if (isPass) {
    reportMsg.innerText = "Well done! You passed the pop assessment.";
  } else {
    reportMsg.innerText = "Keep studying! Focus on the answer explanations below.";
  }
  
  // Circular Radial progress drawing
  const circle = document.getElementById('report-radial-progress');
  const radius = circle.r.baseVal.value;
  const circumference = 2 * Math.PI * radius;
  
  // Adjust stroke values
  circle.style.strokeDasharray = `${circumference}`;
  
  // Trigger animation delay
  setTimeout(() => {
    const offset = circumference - (scorePct / 100) * circumference;
    circle.style.strokeDashoffset = offset;
  }, 100);

  // Questions breakdown review cards
  const reviewContainer = document.getElementById('report-questions-review');
  reviewContainer.innerHTML = '';
  
  gradingDetails.forEach((detail, i) => {
    const card = document.createElement('div');
    card.className = `question-review-card ${detail.isCorrect ? 'correct' : 'incorrect'}`;
    
    card.innerHTML = `
      <div class="review-badge ${detail.isCorrect ? 'correct' : 'incorrect'}">
        ${detail.isCorrect ? 'Correct' : 'Incorrect'}
      </div>
      <h4 style="font-size: 1.05rem; margin-bottom: 0.5rem;">Q${i+1}: ${detail.questionText}</h4>
      <div class="review-answers">
        <div class="review-answer-row">
          <span style="color: var(--text-muted);">Your Answer:</span> 
          <span style="font-weight: 600; color: ${detail.isCorrect ? 'var(--success)' : 'var(--accent)'};">${detail.studentAnswer}</span>
        </div>
        ${!detail.isCorrect ? `
          <div class="review-answer-row">
            <span style="color: var(--text-muted);">Correct Answer:</span> 
            <span style="font-weight: 600; color: var(--success);">${detail.correctAnswer}</span>
          </div>
        ` : ''}
      </div>
      ${detail.explanation ? `
        <div class="review-explanation">
          <strong>Explanation:</strong> ${detail.explanation}
        </div>
      ` : ''}
    `;
    
    reviewContainer.appendChild(card);
  });
}
