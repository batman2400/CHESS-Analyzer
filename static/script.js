document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const tabPaste = document.getElementById('tab-paste');
    const tabUpload = document.getElementById('tab-upload');
    const contentPaste = document.getElementById('content-paste');
    const contentUpload = document.getElementById('content-upload');
    const fileDropArea = document.getElementById('file-drop-area');
    const fileInput = document.getElementById('pgn-file-input');
    const fileNameDisplay = document.getElementById('file-name');
    const pgnTextarea = document.getElementById('pgn-textarea');
    const analyzeBtn = document.getElementById('analyze-btn');
    const btnText = analyzeBtn.querySelector('.btn-text');
    const spinner = document.getElementById('analyze-spinner');
    const errorMessage = document.getElementById('error-message');
    
    const inputSection = document.querySelector('.input-section');
    const resultsSection = document.getElementById('results-section');
    const analysisContent = document.getElementById('analysis-content');
    const resetBtn = document.getElementById('reset-btn');

    let currentFile = null;

    // Tab Switching
    function switchTab(mode) {
        if (mode === 'paste') {
            tabPaste.classList.add('active');
            tabUpload.classList.remove('active');
            contentPaste.classList.add('active');
            contentUpload.classList.remove('active');
            // Clear the other input
            currentFile = null;
            fileInput.value = '';
            fileNameDisplay.textContent = '';
        } else {
            tabUpload.classList.add('active');
            tabPaste.classList.remove('active');
            contentUpload.classList.add('active');
            contentPaste.classList.remove('active');
            // Clear the other input
            pgnTextarea.value = '';
        }
    }

    tabPaste.addEventListener('click', () => switchTab('paste'));
    tabUpload.addEventListener('click', () => switchTab('upload'));

    // File Drop & Select
    function handleFile(file) {
        if (!file) return;
        if (!file.name.endsWith('.pgn')) {
            showError("Please upload a valid .pgn file.");
            return;
        }
        currentFile = file;
        fileNameDisplay.textContent = `Selected: ${file.name}`;
        errorMessage.textContent = '';
    }

    fileInput.addEventListener('change', (e) => {
        handleFile(e.target.files[0]);
    });

    // Drag and drop events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        fileDropArea.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        fileDropArea.addEventListener(eventName, () => fileDropArea.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        fileDropArea.addEventListener(eventName, () => fileDropArea.classList.remove('dragover'), false);
    });

    fileDropArea.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFile(files[0]);
    });

    function showError(msg) {
        errorMessage.textContent = msg;
    }

    function setLoading(isLoading) {
        if (isLoading) {
            analyzeBtn.disabled = true;
            btnText.style.display = 'none';
            spinner.style.display = 'block';
            errorMessage.textContent = '';
        } else {
            analyzeBtn.disabled = false;
            btnText.style.display = 'block';
            spinner.style.display = 'none';
        }
    }

    // Analysis API Call
    analyzeBtn.addEventListener('click', async () => {
        const mode = tabPaste.classList.contains('active') ? 'paste' : 'upload';
        
        const formData = new FormData();
        
        if (mode === 'paste') {
            const text = pgnTextarea.value.trim();
            if (!text) {
                showError("Please paste your PGN text before analyzing.");
                return;
            }
            formData.append('pgn_text', text);
        } else {
            if (!currentFile) {
                showError("Please select a PGN file before analyzing.");
                return;
            }
            formData.append('file', currentFile);
        }

        setLoading(true);

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                body: formData
            });
            
            const data = await response.json();
            
            if (response.ok && data.status === 'success') {
                showResults(data.analysis);
            } else {
                showError(data.error || "An error occurred during analysis.");
            }
        } catch (err) {
            console.error(err);
            showError("Failed to connect to the server.");
        } finally {
            setLoading(false);
        }
    });

    function showResults(markdownText) {
        inputSection.style.display = 'none';
        resultsSection.style.display = 'block';
        
        // Parse markdown using marked.js
        analysisContent.innerHTML = marked.parse(markdownText);
    }

    resetBtn.addEventListener('click', () => {
        resultsSection.style.display = 'none';
        inputSection.style.display = 'block';
        analysisContent.innerHTML = '';
        // Reset inputs
        pgnTextarea.value = '';
        currentFile = null;
        fileInput.value = '';
        fileNameDisplay.textContent = '';
        errorMessage.textContent = '';
    });
});
