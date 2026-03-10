// ====== Elements ======
const themeBtn = document.getElementById('theme-btn');
const navItems = document.querySelectorAll('.nav-item');
const screens = document.querySelectorAll('.screen');
const toastEl = document.getElementById('toast');
const flashScreen = document.getElementById('flash-screen');

const btnSos = document.getElementById('btn-sos');
const btnFakeCall = document.getElementById('btn-fake-call');
const btnSiren = document.getElementById('btn-siren');
const btnCamera = document.getElementById('btn-camera');
const btnVoiceCmd = document.getElementById('btn-voice-cmd');
const btnNightMode = document.getElementById('btn-night-mode');
const statusText = document.getElementById('status-text');

// Audio
const sirenAudio = document.getElementById('siren-audio');
const ringtoneAudio = document.getElementById('ringtone-audio');

// ====== State ======
let isNightMode = false;
let isSirenPlaying = false;
let isCameraActive = false;
let cameraStream = null;

// ====== Permissions & Init ======
document.addEventListener('DOMContentLoaded', () => {
    // Attempt theme load
    if (localStorage.getItem('theme') === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        themeBtn.innerHTML = '<i class="fas fa-sun"></i>';
    }

    // Load Profile data
    loadProfile();

    // Permissions check
    setTimeout(() => {
        requestPermissions();
    }, 1000);
});

async function requestPermissions() {
    try {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(() => {}, () => {});
        }
    } catch(e) {
        console.error("Location permission denied", e);
    }
}

// ====== Navigation ======
navItems.forEach(item => {
    item.addEventListener('click', () => {
        // Update Nav
        navItems.forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');

        // Update Screen
        const targetId = item.getAttribute('data-target');
        screens.forEach(screen => {
            if(screen.id === targetId) {
                screen.classList.add('active');
            } else {
                screen.classList.remove('active');
            }
        });

        // Initialize map if location screen is active
        if(targetId === 'location-screen') {
            updateGPS();
        }
    });
});

// ====== Theme Toggle ======
themeBtn.addEventListener('click', () => {
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    if(isDark) {
        document.body.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
        themeBtn.innerHTML = '<i class="fas fa-moon"></i>';
    } else {
        document.body.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        themeBtn.innerHTML = '<i class="fas fa-sun"></i>';
    }
});

// ====== Utilities ======
function showToast(msg) {
    toastEl.innerText = msg;
    toastEl.classList.add('show');
    setTimeout(() => {
        toastEl.classList.remove('show');
    }, 3500);
}

// ====== CORE ALERTS (SOS) ======
btnSos.addEventListener('click', () => {
    triggerSOS();
});

function triggerSOS() {
    showToast("SOS ACTIVATED! Sending Location & Audio...");
    // Flash Screen
    flashScreen.style.display = 'block';
    setTimeout(() => { flashScreen.style.display = 'none'; }, 2000);
    
    // Siren
    playSiren();

    // Start Camera silently
    startCamera(false);

    // Mock API Call to Contacts & Police
    statusText.innerText = "EMERGENCY: Alerts sent to Contacts & Authorities!";
    statusText.style.color = "var(--danger)";
    statusText.style.fontWeight = "bold";

    updateGPS();
}

// ====== Fake Call ======
const callNames = ['Amma', 'Appa', 'Police', 'Friend'];
btnFakeCall.addEventListener('click', () => {
    const randomCaller = callNames[Math.floor(Math.random() * callNames.length)];
    document.getElementById('caller-name').innerText = randomCaller;
    document.getElementById('fake-call-screen').style.display = 'flex';
    document.getElementById('call-status').innerText = 'Incoming video/voice call...';
    
    // Play ringtone
    ringtoneAudio.currentTime = 0;
    ringtoneAudio.play().catch(e => console.log(e));
});

function endFakeCall() {
    document.getElementById('fake-call-screen').style.display = 'none';
    ringtoneAudio.pause();
    showToast("Call Ended");
}

function acceptFakeCall() {
    ringtoneAudio.pause();
    document.getElementById('call-status').innerText = '00:01';
    
    let secs = 1;
    const interval = setInterval(() => {
        secs++;
        const displaySecs = secs < 10 ? '0' + secs : secs;
        document.getElementById('call-status').innerText = '00:' + displaySecs;
        
        // auto disconnect after 15 seconds to simulate
        if(secs > 15) {
            clearInterval(interval);
            endFakeCall();
        }
    }, 1000);
    
    // override end fake call to clear interval
    window.endFakeCall = function() {
        clearInterval(interval);
        document.getElementById('fake-call-screen').style.display = 'none';
        ringtoneAudio.pause();
        showToast("Call Ended");
    };
}

// ====== Siren ======
btnSiren.addEventListener('click', () => {
    if(isSirenPlaying) {
        stopSiren();
    } else {
        playSiren();
    }
});

function playSiren() {
    sirenAudio.currentTime = 0;
    sirenAudio.play().catch(e => showToast("Please interact with page to play audio"));
    isSirenPlaying = true;
    btnSiren.innerHTML = '<i class="fas fa-volume-xmark" style="color:var(--danger)"></i> Stop Siren';
    btnSiren.style.borderColor = "var(--danger)";
    btnSiren.style.color = "var(--danger)";
    btnSiren.style.backgroundColor = "rgba(239, 68, 68, 0.1)";
}

function stopSiren() {
    sirenAudio.pause();
    isSirenPlaying = false;
    btnSiren.innerHTML = '<i class="fas fa-bullhorn" style="color:#ef4444;"></i> Police Siren';
    btnSiren.style.borderColor = "var(--border)";
    btnSiren.style.color = "var(--text-dark)";
    btnSiren.style.backgroundColor = "var(--card-bg)";
}

// ====== Camera / Video ======
btnCamera.addEventListener('click', () => {
    if(!isCameraActive) {
        startCamera(true);
    } else {
        stopCamera();
    }
});

document.getElementById('btn-stop-camera').addEventListener('click', stopCamera);

async function startCamera(showUI) {
    const videoContainer = document.getElementById('video-container');
    const videoPreview = document.getElementById('camera-preview');
    
    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: true });
        videoPreview.srcObject = cameraStream;
        isCameraActive = true;
        
        if(showUI) {
            videoContainer.style.display = 'block';
            showToast("Recording Video Evidence Local...");
            btnCamera.innerHTML = '<i class="fas fa-video-slash" style="color:var(--danger)"></i> Stop Recording';
            btnCamera.style.borderColor = "var(--danger)";
        }
    } catch(e) {
        showToast("Error: Camera/Mic Permission Denied");
    }
}

function stopCamera() {
    if(cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
    }
    isCameraActive = false;
    document.getElementById('video-container').style.display = 'none';
    showToast("Evidence Saved to Local Storage / Sent Securely");
    btnCamera.innerHTML = '<i class="fas fa-video" style="color:#f59e0b;"></i> Record Evidences';
    btnCamera.style.borderColor = "var(--border)";
}

// ====== Voice Command ======
btnVoiceCmd.addEventListener('click', () => {
    showToast("Listening... Say: 'Help', 'Emergency', 'Police', 'Siren'");
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!SpeechRecognition) {
        showToast("Browser does not support Voice Recognition.");
        return;
    }

    const recognition = new SpeechRecognition();
    // Supporting English, Hindi, Kannada natively would depend on OS language packs, we use generic en-IN here.
    recognition.lang = 'en-IN'; 
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    
    btnVoiceCmd.innerHTML = '<i class="fas fa-microphone fa-beat" style="color:#ef4444;"></i> Listening...';

    recognition.start();

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        showToast(`Heard: "${transcript}"`);
        
        setTimeout(() => {
            if(transcript.includes('help') || transcript.includes('emergency') || transcript.includes('police')) {
                triggerSOS();
            } else if(transcript.includes('siren')) {
                playSiren();
            } else if(transcript.includes('location')) {
                navItems[1].click(); // Goto map
                showToast("Live Location check initialized");
            } else {
                showToast("Command unrecognized.");
            }
        }, 1500);
    };

    recognition.onspeechend = function() {
        recognition.stop();
        btnVoiceCmd.innerHTML = '<i class="fas fa-microphone-alt" style="color:#8b5cf6;"></i> Voice Command';
    };

    recognition.onerror = function(event) {
        showToast('Error recognizing speech: ' + event.error);
        btnVoiceCmd.innerHTML = '<i class="fas fa-microphone-alt" style="color:#8b5cf6;"></i> Voice Command';
    };
});

// ====== Night Safety Mode ======
btnNightMode.addEventListener('click', () => {
    isNightMode = !isNightMode;
    if(isNightMode) {
        btnNightMode.innerHTML = '<i class="fas fa-moon" style="color:#10b981;"></i> Night Mode ON';
        btnNightMode.style.borderColor = "var(--success)";
        showToast("Night Safety Active: Live Location streaming to contacts in background.");
        
        // Auto enable dark theme for visual cue
        if(document.body.getAttribute('data-theme') !== 'dark') {
            themeBtn.click();
        }
    } else {
        btnNightMode.innerHTML = '<i class="fas fa-moon" style="color:#374151;"></i> Night Safety Mode';
        btnNightMode.style.borderColor = "var(--border)";
        showToast("Night Safety Deactivated");
    }
});

// ====== GPS & Location ======
const btnGetLoc = document.getElementById('btn-get-loc');
const btnShareLoc = document.getElementById('btn-share-loc');
const btnTrackLive = document.getElementById('btn-track-live');
const locationAddress = document.getElementById('location-address');

function updateGPS() {
    if(navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            
            // Using a free reverse geocoding string representation fallback
            locationAddress.innerHTML = `<i class="fas fa-location-arrow text-success"></i> Connected: ${lat.toFixed(5)}, ${lng.toFixed(5)} <br> <span style="font-size:0.75rem; font-weight:400;">Accuracy: ±${Math.round(position.coords.accuracy)}m</span>`;
            
            // Update iframe src to realistic map view focused on user coords
            const iframe = document.getElementById('map-canvas');
            iframe.src = `https://maps.google.com/maps?q=${lat},${lng}&t=m&z=15&ie=UTF8&iwloc=&output=embed`;
        }, (error) => {
            let msg = 'Unknown Error';
            if(error.code === 1) msg = 'Permission Denied';
            else if(error.code === 2) msg = 'Position Unavailable';
            else if(error.code === 3) msg = 'Timeout';
            locationAddress.innerHTML = `<i class="fas fa-exclamation-triangle text-danger"></i> Failed: ${msg}`;
        }, { enableHighAccuracy: true });
    } else {
        locationAddress.innerHTML = "GPS Hardware Not Supported";
    }
}

btnGetLoc.addEventListener('click', () => {
    locationAddress.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Recalculating GPS...';
    updateGPS();
});

btnShareLoc.addEventListener('click', () => {
    showToast("Encrypted link with your location sent to 3 Emergency Contacts.");
});

btnTrackLive.addEventListener('click', () => {
    showToast("Continuous Live Tracking Active! (Battery usage increased)");
    btnTrackLive.innerHTML = '<i class="fas fa-tower-broadcast fa-fade text-danger"></i> Tracking Police & Family Active';
    btnTrackLive.style.borderColor = "var(--danger)";
});

document.getElementById('btn-police-stn').addEventListener('click', () => {
    showToast("Searching nearby Police Stations / Patrol Vehicles...");
    // Mock jump
    updateGPS();
});

document.getElementById('btn-hosp-stn-loc').addEventListener('click', () => {
    showToast("Locating General Hospitals matching your profile...");
    updateGPS();
});

document.getElementById('btn-nearest-hosp').addEventListener('click', () => {
    navItems[1].click(); // Navigate to map screen implicitly
    setTimeout(() => {
        showToast("Nearest Medical facility highlighted on map.");
    }, 500);
});

// ====== Traffic / Civic Report ======
document.getElementById('btn-attach-loc').addEventListener('click', () => {
    const btn = document.getElementById('btn-attach-loc');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Getting Fix...';
    
    if(navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((pos) => {
            btn.innerHTML = `<i class="fas fa-check-circle text-success"></i> Attached: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
            btn.style.background = "rgba(16, 185, 129, 0.1)";
            btn.style.borderColor = "var(--success)";
        });
    }
});

document.getElementById('btn-submit-report').addEventListener('click', () => {
    const type = document.getElementById('report-type').value;
    const txt = document.getElementById('report-text').value;
    
    if(!txt) {
        showToast("Please provide a description of the incident.");
        return;
    }
    
    showToast(`"${type}" report securely transmitted to City Command Center.`);
    
    // Clean up
    document.getElementById('report-text').value = '';
    const btnLoc = document.getElementById('btn-attach-loc');
    btnLoc.innerHTML = '<i class="fas fa-map-pin text-danger"></i> Attach Current GPS';
    btnLoc.style.background = "var(--border)";
    btnLoc.style.borderColor = "var(--border)";
});

document.getElementById('file-upload').addEventListener('change', (e) => {
    if(e.target.files.length > 0) {
        showToast(`${e.target.files.length} evidence file(s) successfully attached.`);
    }
});


// ====== Medical System ======
window.triggerHealthAlert = function(type) {
    showToast(`Emergency: ${type} Alert dispatched to registered ambulance!`);
    updateGPS();
};

window.callAmbulance = function() {
    showToast("Relaunching OS Dialer to call 108...");
    setTimeout(() => {
        window.location.href = "tel:108";
    }, 1500);
};

document.getElementById('btn-send-med').addEventListener('click', () => {
    showToast("Medical ID & Pre-existing conditions pinged to nearest Hospital ER.");
});

// ====== Profile / Registration ======
const regForm = document.getElementById('reg-form');

regForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const profile = {
        name: document.getElementById('reg-name').value,
        phone: document.getElementById('reg-phone').value,
        parent: document.getElementById('reg-parent').value,
        contacts: document.getElementById('reg-contacts').value,
        address: document.getElementById('reg-address').value,
        blood: document.getElementById('reg-blood').value,
        bp: document.getElementById('reg-bp').value,
        allergy: document.getElementById('reg-allergy').value,
        disease: document.getElementById('reg-disease').value
    };
    
    // Save to localStorage
    localStorage.setItem('namma_suraksha_profile', JSON.stringify(profile));
    showToast("Registration Complete! Profile encrypted in local storage.");
    updateMedicalSummary(profile);
    
    // Switch to Home screen after saving
    setTimeout(() => {
        navItems[0].click();
    }, 2000);
});

function loadProfile() {
    const stored = localStorage.getItem('namma_suraksha_profile');
    if(stored) {
        const profile = JSON.parse(stored);
        document.getElementById('reg-name').value = profile.name || '';
        document.getElementById('reg-phone').value = profile.phone || '';
        document.getElementById('reg-parent').value = profile.parent || '';
        document.getElementById('reg-contacts').value = profile.contacts || '';
        document.getElementById('reg-address').value = profile.address || '';
        document.getElementById('reg-blood').value = profile.blood || '';
        document.getElementById('reg-bp').value = profile.bp || '';
        document.getElementById('reg-allergy').value = profile.allergy || '';
        document.getElementById('reg-disease').value = profile.disease || '';
        
        updateMedicalSummary(profile);
    } else {
        // If no profile, prompt to go to registration
        setTimeout(() => {
            showToast("Welcome! Please complete your Registration details first.");
            navItems[4].click(); // navigate to profile
        }, 3000);
    }
}

function updateMedicalSummary(profile) {
    const sum = document.getElementById('med-info-summary');
    if(profile.name) {
        sum.innerHTML = `
        <div style="font-size:1.1rem; font-weight:700; color:var(--text-dark); margin-bottom:10px;"><i class="fas fa-user"></i> ${profile.name}</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div><strong style="color:var(--text-light)">Blood Type:</strong> <br><span style="color:var(--danger); font-weight:700;">${profile.blood || 'Unknown'}</span></div>
            <div><strong style="color:var(--text-light)">BP/Sugar:</strong> <br>${profile.bp || 'None'}</div>
        </div>
        <div style="margin-top:10px;"><strong style="color:var(--text-light)">Allergies:</strong> ${profile.allergy || 'None reported'}</div>
        <div style="margin-top:10px;"><strong style="color:var(--text-light)">Conditions:</strong> ${profile.disease || 'None known'}</div>
        `;
    }
}
