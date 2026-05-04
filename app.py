from flask import Flask, render_template, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import os

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "weightless_dev_key_123")

# --- DATABASE CONFIGURATION ---
env_db = os.environ.get("DATABASE_URL")
if env_db and env_db.startswith("postgres://"):
    env_db = env_db.replace("postgres://", "postgresql://", 1)

app.config['SQLALCHEMY_DATABASE_URI'] = env_db or 'sqlite:///database.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# Database Models
class GlobalStat(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    total_words_released = db.Column(db.Integer, default=0)

class JournalEntry(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.Text, nullable=False)
    word_count = db.Column(db.Integer)
    mood_before = db.Column(db.String(50))
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

# Initialize Database
with app.app_context():
    db.create_all()
    if not GlobalStat.query.first():
        db.session.add(GlobalStat(total_words_released=0))
        db.session.commit()

# --- ROUTES ---

@app.route('/')
def index():
    # This renders the main page. index.html MUST be in a folder named /templates
    return render_template('index.html')

@app.route('/api/burn', methods=['POST'])
def burn_thoughts():
    data = request.json
    content = data.get('content', '').strip()
    
    # Calculate word count
    current_words = len(content.split())
    
    # Update Global Total Words
    stats = GlobalStat.query.first()
    stats.total_words_released += current_words
    
    # Save Archive Entry
    new_entry = JournalEntry(
        content=content,
        word_count=current_words,
        mood_before=data.get('mood_before')
    )
    
    db.session.add(new_entry)
    db.session.commit()
    
    return jsonify(total=stats.total_words_released)

@app.route('/api/stats', methods=['GET'])
def get_stats():
    stats = GlobalStat.query.first()
    return jsonify(total=stats.total_words_released)

if __name__ == '__main__':
    # Local development run
    app.run(debug=True)