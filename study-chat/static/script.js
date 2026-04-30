const socket = io();

let currentUsername = '';
let currentRoom = '';

const loginScreen = document.getElementById('login-screen');
const chatScreen = document.getElementById('chat-screen');
const usernameInput = document.getElementById('username');
const roomSelect = document.getElementById('room-select');
const customRoomInput = document.getElementById('custom-room');
const joinBtn = document.getElementById('join-btn');
const roomNameDisplay = document.getElementById('room-name');
const usernameDisplay = document.getElementById('username-display');
const leaveBtn = document.getElementById('leave-btn');
const chatMessages = document.getElementById('chat-messages');
const msgInput = document.getElementById('msg-input');
const sendBtn = document.getElementById('send-btn');
const fileInput = document.getElementById('file-input');

joinBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    const selectedRoom = roomSelect.value;
    const customRoom = customRoomInput.value.trim();

    const room = customRoom !== '' ? customRoom : selectedRoom;

    if (username === '') {
        alert("Please enter a username.");
        return;
    }
    
    if (!room) {
        alert("Please select or enter a room name.");
        return;
    }

    currentUsername = username;
    currentRoom = room;

    loginScreen.classList.add('hidden');
    chatScreen.classList.remove('hidden');
    
    roomNameDisplay.textContent = currentRoom;
    usernameDisplay.textContent = `Logged in as ${currentUsername}`;
    chatMessages.innerHTML = '';

    socket.emit('join', { username: currentUsername, room: currentRoom });
});

leaveBtn.addEventListener('click', () => {
    socket.emit('leave', { username: currentUsername, room: currentRoom });
    
    chatScreen.classList.add('hidden');
    loginScreen.classList.remove('hidden');
    
    currentUsername = '';
    currentRoom = '';
    usernameInput.value = '';
    roomSelect.value = '';
    customRoomInput.value = '';
});

fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;

    if (file.size > 16 * 1024 * 1024) {
        alert("File size exceeds 16MB limit.");
        fileInput.value = '';
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (response.ok) {
            socket.emit('message', {
                username: currentUsername,
                room: currentRoom,
                type: 'file',
                file_type: data.file_type,
                file_url: data.file_url,
                filename: data.filename
            });
        } else {
            alert(data.error || "Upload failed");
        }
    } catch (err) {
        alert("Error uploading file");
        console.error(err);
    }

    fileInput.value = '';
});

function sendMessage() {
    const msg = msgInput.value.trim();
    if (msg !== '') {
        socket.emit('message', {
            username: currentUsername,
            room: currentRoom,
            type: 'text',
            msg: msg
        });
        msgInput.value = '';
        msgInput.focus();
    }
}

sendBtn.addEventListener('click', sendMessage);

msgInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

socket.on('message', (data) => {
    const wrapperDiv = document.createElement('div');
    const messageDiv = document.createElement('div');
    
    wrapperDiv.classList.add('message-wrapper');
    messageDiv.classList.add('message');

    if (data.username === 'System') {
        wrapperDiv.classList.add('system');
        messageDiv.classList.add('system');
        messageDiv.textContent = data.msg;
    } else {
        const isSelf = data.username === currentUsername;
        wrapperDiv.classList.add(isSelf ? 'self' : 'other');
        messageDiv.classList.add(isSelf ? 'self' : 'other');
        
        if (!isSelf) {
            const senderDiv = document.createElement('div');
            senderDiv.classList.add('message-sender');
            senderDiv.textContent = data.username;
            messageDiv.appendChild(senderDiv);
        }
        
        if (data.type === 'text') {
            const textNode = document.createTextNode(data.msg);
            messageDiv.appendChild(textNode);
        } else if (data.type === 'file') {
            if (data.file_type === 'image') {
                const img = document.createElement('img');
                img.src = data.file_url;
                img.classList.add('chat-image');
                img.onclick = () => window.open(data.file_url, '_blank');
                messageDiv.appendChild(img);
            } else if (data.file_type === 'pdf') {
                const pdfLink = document.createElement('a');
                pdfLink.href = data.file_url;
                pdfLink.target = '_blank';
                pdfLink.classList.add('chat-pdf');
                pdfLink.innerHTML = `<span class="pdf-icon">📄</span> <span class="pdf-name">${data.filename}</span>`;
                messageDiv.appendChild(pdfLink);
            }
        }

        const timeDiv = document.createElement('span');
        timeDiv.classList.add('message-time');
        const now = new Date();
        timeDiv.textContent = now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        messageDiv.appendChild(timeDiv);
    }
    
    wrapperDiv.appendChild(messageDiv);
    chatMessages.appendChild(wrapperDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
});
