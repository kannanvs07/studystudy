import os
from flask import Flask, render_template, request, jsonify, url_for
from flask_socketio import SocketIO, join_room, leave_room, emit
from werkzeug.utils import secure_filename

app = Flask(__name__)
app.config['SECRET_KEY'] = 'secret-study-chat-key!'

UPLOAD_FOLDER = os.path.join('static', 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'pdf'}

socketio = SocketIO(app)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
        
        file_url = url_for('static', filename=f'uploads/{filename}')
        file_ext = filename.rsplit('.', 1)[1].lower()
        file_type = 'image' if file_ext in {'png', 'jpg', 'jpeg', 'gif'} else 'pdf'
        
        return jsonify({'file_url': file_url, 'file_type': file_type, 'filename': filename}), 200
    return jsonify({'error': 'Invalid file type'}), 400

@socketio.on('join')
def on_join(data):
    username = data['username']
    room = data['room']
    join_room(room)
    emit('message', {'username': 'System', 'msg': f'{username} has entered the room.', 'type': 'text'}, to=room)

@socketio.on('leave')
def on_leave(data):
    username = data['username']
    room = data['room']
    leave_room(room)
    emit('message', {'username': 'System', 'msg': f'{username} has left the room.', 'type': 'text'}, to=room)

@socketio.on('message')
def on_message(data):
    room = data['room']
    emit('message', data, to=room)

if __name__ == '__main__':
    socketio.run(app, debug=True)
